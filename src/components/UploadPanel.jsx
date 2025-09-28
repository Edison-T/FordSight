import React, { useRef } from "react";

function UploadPanel({ setMasterImg, setCurrentImg }) {
  const masterRef = useRef(null);
  const currentRef = useRef(null);

  const handleUpload = (e, setter) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setter(url);
  };

  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-md">
      <h2 className="text-xl font-semibold mb-2">Upload Images</h2>
      <div className="flex flex-col gap-3">
        <div>
          <label className="block mb-1">Master Image:</label>
          <input
            type="file"
            accept="image/*"
            ref={masterRef}
            onChange={(e) => handleUpload(e, setMasterImg)}
            className="block w-full text-sm text-gray-300 file:mr-3 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500"
          />
        </div>
        <div>
          <label className="block mb-1">Current Image:</label>
          <input
            type="file"
            accept="image/*"
            ref={currentRef}
            onChange={(e) => handleUpload(e, setCurrentImg)}
            className="block w-full text-sm text-gray-300 file:mr-3 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-green-600 file:text-white hover:file:bg-green-500"
          />
        </div>
      </div>
    </div>
  );
}

export default UploadPanel;
