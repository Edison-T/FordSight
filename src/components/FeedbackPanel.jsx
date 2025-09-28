import React from "react";

function FeedbackPanel({ feedback }) {
  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-md">
      <h2 className="text-xl font-semibold mb-2">Feedback</h2>
      {feedback && Object.keys(feedback).length > 0 ? (
        <ul className="space-y-2">
          {Object.entries(feedback).map(([metric, message]) => (
            <li key={metric}>
              <span className="font-bold capitalize">{metric}:</span>{" "}
              <span>{message}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-gray-400">No feedback yet. Upload images above.</p>
      )}
    </div>
  );
}

export default FeedbackPanel;
