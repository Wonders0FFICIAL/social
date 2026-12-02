import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import './legal.css';

const CONTACT = 'jr.official.help@gmail.com';
const UPDATED = 'December 2, 2026';

type Doc = { title: string; intro: string; sections: [string, React.ReactNode][] };

const PRIVACY: Doc = {
  title: 'Privacy Policy',
  intro:
    'social lets people build a small page of links. This policy explains what we store, why, who else touches it, and how you can take it back. We keep it short because we collect very little.',
  sections: [
    [
      'What we collect',
      <ul key="c">
        <li><b>Your account.</b> When you sign in with Google we receive your name, email address, profile photo and Google account ID. That is all we use from Google.</li>
        <li><b>Your page.</b> Everything you put on it: username, display name, bio, links, text, colours, images you upload and anything else you add. Your page is public by design.</li>
        <li><b>Messages from contact forms.</b> If a visitor uses a contact form on a page, the name, email and message they type are stored and shown to the page owner in their inbox.</li>
        <li><b>Reports.</b> If someone reports a page, we store the reason, their details text and a one-way hash of their connection address so one person cannot flood the queue.</li>
        <li><b>Visit and click counts.</b> We count how many times a page was opened and how many times each link was clicked, per day. These are plain numbers. We do not store IP addresses, device details or any ID that follows a visitor around, and we ignore visits from the page owner and from known bots.</li>
        <li><b>Spam protection.</b> To stop abuse we keep a one-way hash of the connection address together with the action (for example, sending a form). These records are deleted automatically within 24 hours.</li>
      </ul>,
    ],
    [
      'Cookies',
      <p key="k">
        We use one essential cookie to keep you signed in (it lasts up to 30 days and is only readable by our server). Signing in with more than one account stores a second essential cookie of the same kind.
        We do not use advertising, tracking or analytics cookies, and we do not show ads.
      </p>,
    ],
    [
      'Who else is involved',
      <>
        <p>We rely on a few providers to run the service. They process data on our behalf, or because your browser contacts them directly:</p>
        <ul>
          <li><b>Google</b>: sign-in, the fonts used on the site, and small website icons shown next to some links.</li>
          <li><b>Vercel</b>: hosting of the website and its server functions.</li>
          <li><b>MongoDB Atlas</b>: the database where accounts, pages, images and messages are stored.</li>
          <li><b>Embedded content</b>: if a page shows a YouTube, Spotify, TikTok, Instagram or Vimeo player, your browser loads it from that service, which has its own privacy policy and may set its own cookies.</li>
        </ul>
        <p>We do not sell your data and we do not share it for advertising.</p>
      </>,
    ],
    [
      'How long we keep things',
      <p key="h">
        Your page, uploads and inbox stay until you delete them or delete your account. Daily visit and click totals are removed after 90 days. Spam-protection records are removed within 24 hours. Reports are kept until a moderator has dealt with them.
      </p>,
    ],
    [
      'Your choices',
      <ul key="y">
        <li><b>Download your data.</b> In the editor, open the Start tab and choose “Download my data” for a copy of everything stored about you.</li>
        <li><b>Delete your account.</b> In the same place, “Delete account” permanently removes your page, uploaded images, inbox messages and numbers, and frees your username.</li>
        <li><b>Correct or remove something.</b> You can edit or delete anything on your page at any time. A message someone sent through your contact form is visible to you only; to have a message removed, email us.</li>
        <li>If you are in a place with data-protection rights (for example the EU, UK or India), you may also ask us to access, correct or erase your data, or object to how it is used, by emailing us.</li>
      </ul>,
    ],
    [
      'Children',
      <p key="ch">social is not meant for children under 13, and we do not knowingly collect their data. If you believe a child has made a page, tell us and we will remove it.</p>,
    ],
    [
      'Security',
      <p key="s">
        Connections are encrypted, sign-in tokens are signed and kept in protected cookies, and uploads are checked before they are stored. No service is perfectly secure, so please do not put secrets in your page or in contact-form messages.
      </p>,
    ],
    [
      'Changes and contact',
      <p key="cc">
        If we change this policy in a meaningful way we will update the date below. Questions or requests: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>,
    ],
  ],
};

const TERMS: Doc = {
  title: 'Terms of Service',
  intro: 'By creating a page or using social you agree to these terms. They are written to be read, so please do.',
  sections: [
    [
      'The service',
      <p key="a">
        social is a free service for building a public page of links, images, text and embeds at a web address of the form <code>social.jrofficial.org/yourname</code>. It is provided as is, may change, and may be paused or discontinued. We try to keep it reliable but cannot promise it will always be available.
      </p>,
    ],
    [
      'Your account',
      <ul key="b">
        <li>You need a Google account to sign in. You are responsible for what happens under your account.</li>
        <li>You must be at least 13 years old, or the minimum age in your country to use online services, whichever is higher.</li>
        <li>Usernames are first come, first served. We may reclaim or change names that are reserved, misleading, or that impersonate someone.</li>
        <li>Up to 3 accounts can be signed in at once in the same browser. Please do not create extra accounts to get around a restriction or a removal.</li>
      </ul>,
    ],
    [
      'Your content',
      <p key="c">
        You own what you put on your page. You give us permission to store it, show it publicly, and make previews of it (for example a link-preview card) so the service can work. You promise that you have the right to share it and that it does not break the rules below.
      </p>,
    ],
    [
      'What is not allowed',
      <ul key="d">
        <li>Anything illegal, or that sexualises or endangers children.</li>
        <li>Harassment, threats, hate, or doxxing: posting someone’s private information.</li>
        <li>Pretending to be another person, brand or organisation, or fake “official” pages and pages built to look like another website.</li>
        <li>Phishing, scams, malware, or links to them. Spam or misleading links.</li>
        <li>Content that infringes someone’s copyright or other rights.</li>
        <li>Collecting other people’s data without their knowledge through a contact form.</li>
        <li>Attacking, overloading or probing the service, or scraping it at a harmful rate.</li>
      </ul>,
    ],
    [
      'Reports and moderation',
      <p key="e">
        Anyone can report a page. We may hide or remove pages, content or accounts that break these terms or put people at risk, usually without notice when it is urgent. If you think we got it wrong, email us and we will look again.
      </p>,
    ],
    [
      'Ending things',
      <p key="f">
        You can delete your account whenever you like from the editor, which removes your data as described in the <Link to="/privacy">Privacy Policy</Link>. We may suspend or end accounts that break these terms.
      </p>,
    ],
    [
      'Liability',
      <p key="g">
        The service is provided without warranties of any kind. To the extent the law allows, we are not responsible for lost content, lost visitors, downtime, or for what other people post or link to. Please keep your own copy of anything important; the “Download my data” button is there for that.
      </p>,
    ],
    [
      'Changes and contact',
      <p key="h">
        We may update these terms. If a change is significant we will update the date below, and continuing to use social afterwards means you accept it. Questions: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>,
    ],
  ],
};

export default function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const doc = kind === 'privacy' ? PRIVACY : TERMS;
  useEffect(() => {
    document.title = `${doc.title} · social`;
    window.scrollTo(0, 0);
  }, [doc.title]);

  return (
    <div className="lg-root">
      <header className="lg-bar">
        <Link to="/" aria-label="Home" className="lg-logo">
          <Logo size={26} />
        </Link>
        <nav>
          <Link to="/privacy" aria-current={kind === 'privacy' ? 'page' : undefined}>Privacy</Link>
          <Link to="/terms" aria-current={kind === 'terms' ? 'page' : undefined}>Terms</Link>
        </nav>
      </header>
      <main className="lg-main">
        <h1>{doc.title}</h1>
        <p className="lg-updated">Last updated {UPDATED}</p>
        <p className="lg-intro">{doc.intro}</p>
        {doc.sections.map(([h, body]) => (
          <section key={h}>
            <h2>{h}</h2>
            {body}
          </section>
        ))}
      </main>
      <footer className="lg-foot">
        <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link> · <a href={`mailto:${CONTACT}`}>Contact</a>
      </footer>
    </div>
  );
}
