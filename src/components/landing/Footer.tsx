import Link from "next/link";
import { useTranslations } from "next-intl";
import { LandingBrand } from "./Navbar";

interface FooterLink {
  href: string;
  label: string;
  external?: boolean;
}

function FooterColumn({
  id,
  heading,
  links,
}: {
  id: string;
  heading: string;
  links: readonly FooterLink[];
}) {
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className="landing-footer-heading">
        {heading}
      </h2>
      <ul className="landing-footer-links">
        {links.map((link) => (
          <li key={link.href}>
            {link.external ? (
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="landing-footer-link"
              >
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className="landing-footer-link">
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Footer() {
  const t = useTranslations();

  const resources: FooterLink[] = [
    {
      href: "https://docs.auktiva.org",
      label: t("nav.documentation"),
      external: true,
    },
    {
      href: "https://github.com/thomsa/auktiva",
      label: t("footer.github"),
      external: true,
    },
    { href: "/changelog", label: t("footer.changelog") },
  ];

  const legal: FooterLink[] = [
    { href: "/privacy", label: t("footer.privacyPolicy") },
    { href: "/terms", label: t("footer.termsOfService") },
    { href: "/credits", label: t("footer.photoCredits") },
  ];

  return (
    <footer className="landing-footer">
      <div className="landing-wrap">
        <div className="landing-footer-cols">
          <div className="landing-footer-brand">
            <LandingBrand />
            <p className="landing-footer-description">
              {t("footer.description")}
            </p>
          </div>
          <FooterColumn
            id="landing-footer-resources"
            heading={t("footer.resources")}
            links={resources}
          />
          <FooterColumn
            id="landing-footer-legal"
            heading={t("footer.legal")}
            links={legal}
          />
        </div>

        <div className="landing-footer-base">
          <p>
            © {new Date().getFullYear()} {t("common.appName")}.{" "}
            {t("footer.allRightsReserved")}
          </p>
          <p>
            {t("footer.designedBy")}{" "}
            <a href="https://tamaslorincz.com">Tamas Lorincz</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
