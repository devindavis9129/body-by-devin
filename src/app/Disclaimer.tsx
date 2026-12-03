/** The "not medical advice" note. Shown on first launch and in Settings. */
export function Disclaimer() {
  return (
    <div className="disclaimer">
      <p>
        Body By Devin is a personal wellness tool for tracking how you feel and building good
        habits. It is <strong>not medical advice, diagnosis, or treatment</strong>.
      </p>
      <p>
        Check with your doctor or another qualified professional before making changes to your
        health care, diet, exercise, or CPAP use. If something feels off, trust that and get it
        checked out.
      </p>
    </div>
  );
}
