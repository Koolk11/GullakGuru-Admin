function SolutionDisplay({ solutionType, solutionText, solutionMediaUrl }) {
  if (solutionType === 'image') {
    return (
      <img
        src={solutionMediaUrl}
        alt="Solution"
        className="mt-2 h-32 w-full max-w-sm rounded-lg border border-slate-200 object-cover"
      />
    );
  }

  if (solutionType === 'video') {
    return (
      <video
        src={solutionMediaUrl}
        controls
        className="mt-2 h-32 w-full max-w-sm rounded-lg border border-slate-200"
      />
    );
  }

  return <p className="mt-2 text-sm text-ink-700">{solutionText}</p>;
}

export default SolutionDisplay;
