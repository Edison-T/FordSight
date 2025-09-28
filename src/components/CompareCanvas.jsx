import React, { useEffect, useRef } from "react";

function CompareCanvas({ masterImg, currentImg }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (masterImg && currentImg && canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      const img1 = new Image();
      const img2 = new Image();

      img1.src = masterImg;
      img2.src = currentImg;

      img1.onload = () => {
        // ---- Scale to fit container width ----
        const maxWidth = 500; // adjust as needed
        const scale = Math.min(maxWidth / img1.width, 1); // never upscale
        const newWidth = img1.width * scale;
        const newHeight = img1.height * scale;

        canvasRef.current.width = newWidth;
        canvasRef.current.height = newHeight;

        // Draw master (scaled)
        ctx.drawImage(img1, 0, 0, newWidth, newHeight);

        img2.onload = () => {
          ctx.globalAlpha = 0.5;
          ctx.drawImage(img2, 0, 0, newWidth, newHeight);
          ctx.globalAlpha = 1.0;
        };
      };
    }
  }, [masterImg, currentImg]);

  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-md">
      <h2 className="text-xl font-semibold mb-2">Image Comparison</h2>
      <canvas
        ref={canvasRef}
        className="max-w-full h-auto mx-auto block rounded"
      ></canvas>
      {!masterImg && !currentImg && (
        <p className="text-gray-400 mt-2">Upload two images to compare.</p>
      )}
    </div>
  );
}

export default CompareCanvas;
