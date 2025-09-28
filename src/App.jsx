import React, { useState, useRef, useEffect } from "react";
import UploadPanel from "./components/UploadPanel";
import CompareCanvas from "./components/CompareCanvas";
import FeedbackPanel from "./components/FeedbackPanel";

function App() {
  const [masterImg, setMasterImg] = useState(null);
  const [currentImg, setCurrentImg] = useState(null);
  const [feedback, setFeedback] = useState({});
  const canvasRef = useRef(null);

  useEffect(() => {
    if (masterImg && currentImg) {
      analyzeImages(masterImg, currentImg);
    }
  }, [masterImg, currentImg]);

  const analyzeImages = (masterUrl, currentUrl) => {
    if (!window.cv) return;

    const masterImgEl = new Image();
    const currentImgEl = new Image();

    masterImgEl.src = masterUrl;
    currentImgEl.src = currentUrl;

    masterImgEl.onload = () => {
      currentImgEl.onload = () => {
        let masterMat = cv.imread(masterImgEl);
        let currMat = cv.imread(currentImgEl);

        let feedbackResults = {};

        // ---- Contrast ----
        const contrastMaster = getContrast(masterMat);
        const contrastCurr = getContrast(currMat);
        if (Math.abs(contrastMaster - contrastCurr) > 15) {
          feedbackResults.contrast = `
            📷 Lighting Issue: Your image looks too dark/bright.
            👉 Tip: Adjust room lighting or avoid shadows.
            ⚙️ Technical: Target contrast ≈ ${contrastMaster.toFixed(1)} (current ${contrastCurr.toFixed(1)}).
          `;
        } else {
          feedbackResults.contrast = "✅ Contrast looks good (lighting is balanced).";
        }

        // ---- Sharpness ----
        const sharpMaster = getSharpness(masterMat);
        const sharpCurr = getSharpness(currMat);
        if (sharpCurr < sharpMaster * 0.7) {
          feedbackResults.sharpness = `
            🔍 Blurry Image Detected.
            👉 Tip: Hold the camera steady or move closer until details are crisp.
            ⚙️ Technical: Master sharpness ${sharpMaster.toFixed(1)}, current ${sharpCurr.toFixed(1)}.
          `;
        } else {
          feedbackResults.sharpness = "✅ Sharpness is acceptable (image is in focus).";
        }

        // ---- Position/Zoom/Angle ----
        const transform = compareFeatures(masterMat, currMat);
        if (transform) {
          feedbackResults.position = `
            🎯 Alignment Off.
            👉 Tip: Shift the camera slightly (${transform.dx.toFixed(1)}px right/left, ${transform.dy.toFixed(1)}px up/down).
            ⚙️ Technical: dx=${transform.dx.toFixed(1)}, dy=${transform.dy.toFixed(1)}.
          `;
          feedbackResults.zoom =
            Math.abs(transform.scale - 1) > 0.05
              ? `
                🔎 Zoom Mismatch.
                👉 Tip: Move camera closer/further to match size.
                ⚙️ Technical: Detected scale=${transform.scale.toFixed(2)}.
              `
              : "✅ Zoom looks fine.";
          feedbackResults.angle =
            Math.abs(transform.angle) > 2
              ? `
                🔄 Rotation Detected.
                👉 Tip: Rotate your camera by about ${transform.angle.toFixed(1)}°.
                ⚙️ Technical: Angle offset = ${transform.angle.toFixed(1)}°.
              `
              : "✅ Angle looks correct.";
        } else {
          feedbackResults.position = `
            ⚠️ Could not detect enough features.
            👉 Tip: Ensure both images capture the same subject clearly.
          `;
        }

        setFeedback(feedbackResults);

        masterMat.delete();
        currMat.delete();
      };
    };
  };

  // ---- Helpers ----
  const getContrast = (mat) => {
    let gray = new cv.Mat();
    cv.cvtColor(mat, gray, cv.COLOR_RGBA2GRAY, 0);
    let mean = new cv.Mat();
    let stddev = new cv.Mat();
    cv.meanStdDev(gray, mean, stddev);
    let contrast = stddev.doubleAt(0, 0);
    gray.delete();
    mean.delete();
    stddev.delete();
    return contrast;
  };

  const getSharpness = (mat) => {
    let gray = new cv.Mat();
    cv.cvtColor(mat, gray, cv.COLOR_RGBA2GRAY, 0);
    let lap = new cv.Mat();
    cv.Laplacian(gray, lap, cv.CV_64F);
    let mean = new cv.Mat();
    let stddev = new cv.Mat();
    cv.meanStdDev(lap, mean, stddev);
    let sharpness = stddev.doubleAt(0, 0) ** 2;
    gray.delete();
    lap.delete();
    mean.delete();
    stddev.delete();
    return sharpness;
  };

  const compareFeatures = (mat1, mat2) => {
    let orb = new cv.ORB();
    let kp1 = new cv.KeyPointVector();
    let kp2 = new cv.KeyPointVector();
    let des1 = new cv.Mat();
    let des2 = new cv.Mat();
    orb.detectAndCompute(mat1, new cv.Mat(), kp1, des1);
    orb.detectAndCompute(mat2, new cv.Mat(), kp2, des2);

    let bf = new cv.BFMatcher(cv.NORM_HAMMING, true);
    let matches = new cv.DMatchVector();
    bf.match(des1, des2, matches);

    if (matches.size() < 4) return null;

    let srcPts = [];
    let dstPts = [];
    for (let i = 0; i < matches.size(); i++) {
      let m = matches.get(i);
      srcPts.push(kp1.get(m.queryIdx).pt);
      dstPts.push(kp2.get(m.trainIdx).pt);
    }

    let srcMat = cv.matFromArray(
      srcPts.length,
      1,
      cv.CV_32FC2,
      [].concat(...srcPts.map((p) => [p.x, p.y]))
    );
    let dstMat = cv.matFromArray(
      dstPts.length,
      1,
      cv.CV_32FC2,
      [].concat(...dstPts.map((p) => [p.x, p.y]))
    );
    let H = cv.findHomography(srcMat, dstMat, cv.RANSAC);

    if (!H || H.empty()) return null;

    // Extract rotation/scale/translation
    let dx = H.doubleAt(0, 2);
    let dy = H.doubleAt(1, 2);
    let scale = Math.sqrt(
      H.doubleAt(0, 0) ** 2 + H.doubleAt(1, 0) ** 2
    );
    let angle =
      (Math.atan2(H.doubleAt(1, 0), H.doubleAt(0, 0)) * 180) /
      Math.PI;

    srcMat.delete();
    dstMat.delete();
    H.delete();

    return { dx, dy, scale, angle };
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <h1 className="text-3xl font-bold mb-4">Image Alignment Feedback</h1>
      <UploadPanel setMasterImg={setMasterImg} setCurrentImg={setCurrentImg} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <CompareCanvas masterImg={masterImg} currentImg={currentImg} />
        <FeedbackPanel feedback={feedback} />
      </div>
    </div>
  );
}

export default App;
