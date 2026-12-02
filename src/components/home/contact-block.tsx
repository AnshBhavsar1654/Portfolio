import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { ContactForm } from "@/components/home/contact-form";
import { CopyEmail } from "@/components/home/copy-email";
import { GitHubActivity } from "@/components/home/github-activity";
import { LeetCodeActivity } from "@/components/home/leetcode-activity";
import { profile } from "@/content/profile";
import styles from "./editorial-sections.module.css";

const professionalLinks = [
  { name: "LinkedIn", href: profile.socials.linkedin },
  { name: "GitHub", href: profile.socials.github },
  { name: "Hugging Face", href: profile.socials.huggingface },
];

export function ContactBlock() {
  return (
    <>
      <div className={styles.contact}>
        <div>
          <p>{profile.contact.availability}</p>
          <CopyEmail />
          <ul className={styles.professionalLinks}>
            {professionalLinks.map(({ name, href }) => (
              <li key={name}>
                <a href={href}>
                  {name} <ArrowUpRight aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <ContactForm />
      </div>
      <section
        className={styles.activity}
        id="activity"
        aria-labelledby="activity-heading"
      >
        <h3 id="activity-heading">Engineering activity</h3>
        <div className={styles.activityPair}>
          <GitHubActivity />
          <LeetCodeActivity />
        </div>
      </section>
    </>
  );
}
