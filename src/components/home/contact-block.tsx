import { EnvelopeSimple } from "@phosphor-icons/react/dist/ssr/EnvelopeSimple";
import { FileText } from "@phosphor-icons/react/dist/ssr/FileText";
import { ContactForm } from "@/components/home/contact-form";
import { CopyEmail } from "@/components/home/copy-email";
import { GitHubActivity } from "@/components/home/github-activity";
import { LeetCodeActivity } from "@/components/home/leetcode-activity";
import { BrandIcon, type BrandName } from "@/components/site/brand-icon";
import { ResumeTrigger } from "@/components/site/resume-dialog";
import { profile } from "@/content/profile";
import styles from "./editorial-sections.module.css";

const CONNECT_LINKS: {
  label: string;
  href: string;
  name: BrandName;
}[] = [
  { label: "GitHub", href: profile.socials.github, name: "github" },
  { label: "LeetCode", href: profile.socials.leetcode, name: "leetcode" },
  {
    label: "Hugging Face",
    href: profile.socials.huggingface,
    name: "huggingface",
  },
  { label: "LinkedIn", href: profile.socials.linkedin, name: "linkedin" },
  { label: "Instagram", href: profile.socials.instagram, name: "instagram" },
  { label: "X", href: profile.socials.x, name: "x" },
];

export function ContactBlock() {
  return (
    <div className={styles.contact}>
      <div>
        <p className="text-body leading-(--leading-body)">
          {profile.contact.availability}
        </p>
        <CopyEmail />
        <ul className={styles.connectLinks}>
          <li>
            <ResumeTrigger aria-label="Resume" title="Resume">
              <FileText aria-hidden size={22} />
            </ResumeTrigger>
          </li>
          {CONNECT_LINKS.map(({ label, href, name }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                title={label}
              >
                <BrandIcon name={name} size={22} />
              </a>
            </li>
          ))}
          <li>
            <a
              href={`mailto:${profile.email}`}
              aria-label="Email"
              title="Email"
            >
              <EnvelopeSimple aria-hidden size={22} />
            </a>
          </li>
        </ul>
      </div>
      <ContactForm />
    </div>
  );
}

// Sits under the toolkit so the page closes on the contact invitation.
export function EngineeringActivity() {
  return (
    <section
      className={styles.activity}
      id="activity"
      aria-label="Engineering activity"
    >
      <div className={styles.activityPair}>
        <GitHubActivity />
        <LeetCodeActivity />
      </div>
    </section>
  );
}
