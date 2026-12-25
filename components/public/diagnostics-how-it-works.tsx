import { fillTemplate } from '@/lib/test-day';
import type { Dictionary } from '@/lib/i18n/types';

/**
 * Three-step explainer for the Lab tests page. It sits inside the teal Sunday
 * panel, so its colours are set by that panel.
 */
export function DiagnosticsHowItWorks({
  dict,
  params,
}: {
  dict: Dictionary;
  /** Fills the Sunday window and technician arrival time into the step copy. */
  params: Record<string, string | number>;
}) {
  const STEPS = dict.diagnostics.steps;
  return (
    <div className="how">
      <p className="kick">{dict.diagnostics.howEyebrow}</p>
      <div className="hw">
        <h2 className="h3">{dict.diagnostics.howHeading}</h2>
        <p>{dict.diagnostics.howSub}</p>
      </div>
      <ol className="steps">
        {STEPS.map((step, i) => (
          <li key={step.title}>
            <span className="n" aria-hidden>
              {i + 1}
            </span>
            <b>{step.title}</b>
            <span className="t">{fillTemplate(step.body, params)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
