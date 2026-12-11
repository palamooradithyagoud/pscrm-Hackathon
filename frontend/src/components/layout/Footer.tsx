import React from 'react';
import { FOOTER_DATA } from '../../data/rankupData';
import { InstagramIcon, LinkedInIcon, YouTubeIcon } from '../ui/Icons';
import { Logo } from '../ui/MotionPrimitives';

export const Footer: React.FC = () => {
  return (
    <footer className="footer-wrapper">
      <div className="footer-card">
        <div className="footer-main">
          {/* Brand Column */}
          <div className="footer-brand">
            <Logo variant="large" href="#top" />
            <p className="preset-body-md footer-tagline">{FOOTER_DATA.tagline}</p>

            <div className="footer-follow">
              <h5 className="preset-h5-label">{FOOTER_DATA.followHeading}</h5>
              <div className="footer-socials">
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="footer-social-btn"
                >
                  <InstagramIcon size={19} color="currentColor" />
                </a>
                <a
                  href="https://www.linkedin.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="footer-social-btn"
                >
                  <LinkedInIcon size={19} color="currentColor" />
                </a>
                <a
                  href="https://www.youtube.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="footer-social-btn"
                >
                  <YouTubeIcon size={19} color="currentColor" />
                </a>
              </div>
            </div>
          </div>

          {/* Explore Column */}
          <div className="footer-col">
            <p className="preset-h5-label">{FOOTER_DATA.exploreColumn.heading}</p>
            <div className="footer-col-spacer" />
            {FOOTER_DATA.exploreColumn.links.map((link) => (
              <a key={link.label} href={link.href} className="preset-body-md footer-link">
                {link.label}
              </a>
            ))}
          </div>

          {/* Resources Column */}
          <div className="footer-col">
            <p className="preset-h5-label">{FOOTER_DATA.resourcesColumn.heading}</p>
            <div className="footer-col-spacer" />
            {FOOTER_DATA.resourcesColumn.links.map((link) => (
              <a key={link.label} href={link.href} className="preset-body-md footer-link">
                {link.label}
              </a>
            ))}
          </div>

          {/* Follow Us Column */}
          <div className="footer-col">
            <p className="preset-h5-label">{FOOTER_DATA.followColumn.heading}</p>
            <div className="footer-col-spacer" />
            {FOOTER_DATA.followColumn.links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="preset-body-md footer-link"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>

        <div className="footer-bottom">
          <p className="preset-body-md" style={{ color: 'var(--token-ink)' }}>
            {FOOTER_DATA.copyright}
          </p>
          <p className="preset-body-sm">{FOOTER_DATA.previewNote}</p>
        </div>
      </div>
    </footer>
  );
};
