import { EngineeringActivity } from "./contact-block";
import { QuoteBlock } from "./quote-block";
import { Skills } from "./skills";

// Flat logo wall, then the GitHub and LeetCode activity that backs it up.
export function TechnicalToolkit() {
  return (
    <>
      <Skills />
      <EngineeringActivity />
    </>
  );
}

// Centered quotes over the halftone portraits that BackdropStage fades in.
export function QuoteInterlude() {
  return (
    <div className="halo">
      <QuoteBlock />
    </div>
  );
}
