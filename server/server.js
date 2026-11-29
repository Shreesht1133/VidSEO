require('dotenv').config();
const express= require("express");
const cors= require("cors");
const multer=require("multer");
const path=require("path");
const mongoose = require('mongoose'); 
const Video = require('./models/Video');
const fs = require('fs/promises');
const { GoogleGenAI, createPartFromUri } = require('@google/genai');


const app=express();
const PORT=process.env.PORT || 5000;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
async function generateWithRetry(aiClient, payload, retries = 3, delay = 2000) {
    for (let i = 0; i < retries; i++) {
        try {
            return await aiClient.models.generateContent(payload);
        } catch (error) {
            if (error.status === 503 && i < retries - 1) {
                console.warn(`AI model busy (503). Retrying attempt ${i + 2} in ${delay / 1000}s...`);
                await new Promise(resolve => setTimeout(resolve, delay));
                delay *= 2; 
            } else {
                throw error; 
            }
        }
    }
}

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("Connected to MongoDB Atlas successfully!"))
    .catch((err) => console.error("MongoDB connection error:", err));
app.use(cors());
const storage=multer.diskStorage({
    destination: (req,file,cb)=>{
        cb(null,'uploads/');
    },
    filename:(req,file,cb)=>{
        const uniqueSuffix = Date.now()+'-'+Math.round(Math.random()*1E9);
        cb(null,uniqueSuffix+ path.extname(file.originalname));
    }
});
const upload =multer({storage: storage});
app.get('/',(req,res)=>{
    res.send("VidSEO Backend is running!");
})

async function waitForActiveFile(aiClient, fileName, maxAttempts = 30, intervalMs = 2000) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const current = await aiClient.files.get({ name: fileName });
        if (current.state === 'ACTIVE') {
            return current;
        }
        if (current.state === 'FAILED') {
            throw new Error(`Gemini file processing failed for ${fileName}`);
        }
        await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
    throw new Error(`Timed out waiting for Gemini file ${fileName} to become ACTIVE`);
}


app.post('/api/upload', upload.single('file'), async (req, res) => {
    let remoteFile = null;

    try {
        if (!req.file) {
            return res.status(400).json({ error: "No file received by server" });
        }

        const newVideo = new Video({
            originalName: req.file.originalname,
            storedFilename: req.file.filename,
            fileSize: req.file.size
        });
        const savedVideo = await newVideo.save();
        console.log("Saved metadata to MongoDB:", savedVideo._id);

        console.log("Uploading video to Gemini Files API:", req.file.originalname);
        const uploaded = await ai.files.upload({
            file: req.file.path,
            mimeType: req.file.mimetype
        });
        remoteFile = await waitForActiveFile(ai, uploaded.name);

        console.log("Analyzing video content...");
        const aiResponse = await generateSeoWithAutoModel(ai, {
            contents: [
                createPartFromUri(remoteFile.uri, remoteFile.mimeType),{
            text: `Watch and analyze this video (original filename: "${req.file.originalname}").
            Base your output on what actually happens, is shown, and is spoken/heard in the video—not just the filename.
            Generate an SEO-optimized YouTube title, an engaging description, and a ranked list of tags.
            Break the tags into tiers ('Primary' for high-volume broad terms, and 'Long-Tail' for niche terms)
            and assign each a relevance score from 1 to 100.`
        }
        ],
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: 'OBJECT',
                    properties: {
                        title: { type: 'STRING' },
                        description: { type: 'STRING' },
                        tags: {
                            type: 'ARRAY',
                            items: {
                                type: 'OBJECT',
                                properties: {
                                    name: { type: 'STRING' },
                                    tier: { type: 'STRING', enum: ['Primary', 'Long-Tail'] },
                                    relevanceScore: { type: 'INTEGER' }
                                },
                                required: ['name', 'tier', 'relevanceScore']
                            }
                        }
                    },
                    required: ['title', 'description', 'tags']
                }
            }
        });

        if (!aiResponse?.text) {
            throw new Error("Gemini returned an empty response");
        }

        const seoResult = JSON.parse(aiResponse.text);
        console.log("Generated SEO Data:", seoResult);

        savedVideo.seoData = seoResult;
        await savedVideo.save();

        res.status(200).json({
            message: "Video analyzed and processed successfully!",
            videoId: savedVideo._id,
            filename: req.file.filename,
            size: req.file.size,
            seoData: seoResult
        });
    }  catch (error) {
        if (req.file?.path) {
            await fs.unlink(req.file.path).catch((unlinkErr) => {
                console.error("Failed to remove local uploaded file:", unlinkErr);
            });
        }
        if (savedVideo?._id) {
            await Video.findByIdAndDelete(savedVideo._id).catch((dbErr) => {
                console.error("Failed to clean up incomplete Video record:", dbErr);
            });
        }
        console.error("Server upload error:", error);
        res.status(500).json({
            error: "Failed to generate SEO data from video. Please try again."
        });
    } finally {
        if (remoteFile?.name) {
            await ai.files.delete({ name: remoteFile.name }).catch((delErr) => {
                console.error("Failed to clean up remote Gemini file:", delErr);
            });
        }
    }
});
let cachedModels = null;

async function getAvailableSeoModels(aiClient) {
    if (cachedModels && cachedModels.length > 0) {
        return cachedModels;
    }

    const pager = await aiClient.models.list();
    const candidates = [];

    for await (const m of pager) {
        const name = m.name?.replace(/^models\//, '') || '';
        const methods = m.supportedActions || m.supportedGenerationMethods || [];

        const supportsGenerate = methods.includes('generateContent');
        const isGeminiTextModel =
            name.startsWith('gemini-') &&
            !name.includes('embedding') &&
            !name.includes('imagen') &&
            !name.includes('veo') &&
            !name.includes('tts') &&
            !name.includes('robotics');

        if (supportsGenerate && isGeminiTextModel) {
            candidates.push(name);
        }
    }

    // Prioritize fast Flash models, sorted newest-first
    candidates.sort((a, b) => {
        const score = (id) => {
            let s = 0;
            if (id.includes('flash-lite')) s += 30;
            else if (id.includes('flash')) s += 20;
            else if (id.includes('pro')) s += 10;
            if (!id.includes('exp') && !id.includes('preview')) s += 5; // prefer stable over preview
            return s;
        };
        return score(b) - score(a) || b.localeCompare(a);
    });

    // Put env-configured model at the very front if set
    if (process.env.GEMINI_MODEL) {
        const preferred = process.env.GEMINI_MODEL.replace(/^models\//, '');
        cachedModels = [preferred, ...candidates.filter((m) => m !== preferred)];
    } else {
        cachedModels = candidates;
    }

    console.log('Discovered available Gemini models:', cachedModels);
    return cachedModels;
}
async function generateSeoWithAutoModel(aiClient, basePayload) {
    const modelsToTry = await getAvailableSeoModels(aiClient);

    if (modelsToTry.length === 0) {
        throw new Error('No Gemini models supporting generateContent are available for this API key.');
    }

    let lastError;
    for (const modelName of modelsToTry) {
        try {
            const response = await generateWithRetry(aiClient, {
                ...basePayload,
                model: modelName,
            });
            console.log(`SEO generated using model: ${modelName}`);
            return response;
        } catch (error) {
            lastError = error;
            // If model is retired (404) or doesn't support JSON schema/feature (400), try next model
            if (error.status === 404 || error.status === 400) {
                console.warn(`Model ${modelName} failed (${error.status}), trying next available model...`);
                continue;
            }
            // For auth (401/403) or exhausted transient retries, stop immediately
            throw error;
        }
    }

    // Clear cache so next request re-fetches fresh models
    cachedModels = null;
    throw lastError;
}



app.listen(PORT, () => {
    console.log(`Server running live on http://localhost:${PORT}`);
});