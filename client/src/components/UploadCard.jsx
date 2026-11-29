import { useState } from 'react';

export default function UploadCard(){
    const [file, setFile] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [seoResult, setSeoResult] = useState(null); 

    const handleFileChange = (e)=>{
        const selectedFile = e.target.files[0];
        setFile(selectedFile);
        setSeoResult(null); 
        console.log("Selected file:", selectedFile);
    }

    const handleUpload = async ()=>{
        if(!file){
            console.error("No file uploaded");
            return;
        }
        const isVideoOrAudio = file.type.startsWith('video/') || file.type.startsWith('audio/');
        
        if (!isVideoOrAudio) {
            console.error("Invalid file type. Please upload a video or audio file.");
            alert("Please upload a valid video or audio file.");
            return;
        }
        console.log("Uploading file:", file.name, "Type:", file.type);
        const formData = new FormData();
        formData.append("file", file);
        setIsLoading(true);
        try{
            const response = await fetch("http://localhost:5000/api/upload",{
                method: "POST",
                body: formData,
            });
            const data = await response.json().catch(() => ({}));
            console.log("Server response:", data);
            
           if (!response.ok || !data.seoData) {
                throw new Error(data.error || "Failed to generate SEO data on the server.");
            }
            setSeoResult(data.seoData);
            alert("File uploaded and SEO generated successfully!");
        }
        catch(error){
            console.error("Upload failed:", error);
            alert("Error connecting to the backend server.");
        }
        finally{
            setIsLoading(false);
        }
    };

    return(
        <div className="max-w-xl mx-auto mt-10 space-y-6">
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl">
                <h2 className="text-white font-semibold text-lg mb-4">Upload Video / Audio</h2>
                
                <div className="flex flex-col gap-4">
                    <input 
                        type="file" 
                        className="text-sm text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-zinc-800 file:text-white hover:file:bg-zinc-700 cursor-pointer"
                        onChange={handleFileChange}
                    />
                    {file && (
                        <div className="text-sm text-zinc-300 bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                            <span className="text-zinc-500 font-medium">Selected: </span> 
                            {file.name}
                        </div>
                    )}
                    <button 
                        className="bg-zinc-800 hover:bg-zinc-700 text-white font-medium py-2 px-4 rounded-lg transition disabled:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2" 
                        onClick={handleUpload} 
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <>
                                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                                </svg>
                                Analyzing with Gemini AI...
                            </>
                        ) : (
                            "Upload & Process"
                        )}
                    </button>
                </div>
            </div>

            {seoResult && (
                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl space-y-5 animate-fadeIn">
                    <h2 className="text-white font-semibold text-lg border-b border-zinc-800 pb-3">
                        SEOrdinal AI Results 
                    </h2>

                    <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Optimized Title</span>
                        <div className="mt-1 bg-zinc-950 p-3 rounded-lg border border-zinc-800 text-white text-sm">
                            {seoResult.title}
                        </div>
                    </div>

                    <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Description</span>
                        <div className="mt-1 bg-zinc-950 p-3 rounded-lg border border-zinc-800 text-zinc-300 text-sm whitespace-pre-wrap">
                            {seoResult.description}
                        </div>
                    </div>

                    <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Ranked SEO Tags</span>
                        <div className="flex flex-wrap gap-2 mt-2">
                            {seoResult.tags.map((tag, index) => (
                                <span 
                                    key={index} 
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-2 ${
                                        tag.tier === 'Primary' 
                                            ? 'bg-blue-950/40 text-blue-400 border-blue-900/50' 
                                            : 'bg-zinc-950 text-zinc-300 border-zinc-800'
                                    }`}
                                >
                                    {tag.name}
                                    <span className="bg-zinc-900 px-1.5 py-0.5 rounded text-[10px] text-zinc-400 border border-zinc-800">
                                        {tag.tier} ({tag.relevanceScore})
                                    </span>
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}