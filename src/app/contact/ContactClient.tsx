"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CalendarDays,
  Download,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  FacebookIcon,
  GitHubIcon,
  LinkedInIcon,
  WhatsAppIcon,
} from "@/components/ui/BrandIcons";
import "./contact.css";
import ScrollReveal from "@/components/ui/ScrollReveal";

const INQUIRY_TOPICS = [
  "Computer Engineering Internship",
  "Web Development Opportunity",
  "Academic Project Collaboration",
  "Other Inquiry",
] as const;

type InquiryTopic = (typeof INQUIRY_TOPICS)[number];

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  form?: string;
}

interface ContactApiErrorResponse {
  error?: string;
  fieldErrors?: Partial<Omit<FormErrors, "form">>;
}

function normalizeWhatsAppNumber(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed.startsWith("+")) return null;
  const digits = trimmed.slice(1).replace(/\D/g, "");
  if (!/^977\d{10}$/.test(digits) && !/^[1-9]\d{7,14}$/.test(digits)) return null;
  return digits;
}

function toValidatedHttpsUrl(
  value: string,
  allowedHostnames?: readonly string[]
): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    if (allowedHostnames) {
      const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
      if (!allowedHostnames.some((allowed) =>
        hostname === allowed || hostname.endsWith(`.${allowed}`)
      )) return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

export default function ContactClient({
  profile,
}: {
  profile: {
    email: string;
    phone: string;
    github: string;
    linkedin: string;
    address: string;
    availability: string;
    responseTime: string;
    officeHours: string;
    timeZone: string;
    showLocalTime: boolean;
    calendar: { provider: string; bookingUrl: string };
    bookingSlots: { id: string; label: string; enabled: boolean }[];
    workflow: {
      id: string;
      title: string;
      subtitle: string;
      description: string;
      assetTitle: string;
      assetFormat: string;
      assetUrl: string;
    }[];
    links: { id: string; platform: string; title: string; url: string; category: string }[];
    assets: { id: string; title: string; format: string; url: string }[];
  };
}) {
  const directEmail = profile.email;
  const visibleLinks = profile.links.flatMap((item) => {
    const url = toValidatedHttpsUrl(item.url);
    return item.title.trim() && url ? [{ ...item, url }] : [];
  });
  const visibleAssets = profile.assets.filter((item) => item.title.trim() && item.url.trim());
  const facebookLink = profile.links.find((item) => {
    const normalizedUrl = toValidatedHttpsUrl(item.url, ["facebook.com"]);
    return Boolean(
      normalizedUrl
      && /facebook/i.test(`${item.platform} ${item.title} ${normalizedUrl}`)
    );
  });
  const facebookUrl = facebookLink
    ? toValidatedHttpsUrl(facebookLink.url, ["facebook.com"])
    : null;
  const linkedInUrl = toValidatedHttpsUrl(profile.linkedin, ["linkedin.com"]);
  const githubUrl = toValidatedHttpsUrl(profile.github, ["github.com"]);
  const whatsappNumber = normalizeWhatsAppNumber(profile.phone);
  const [selectedTopic, setSelectedTopic] = useState<InquiryTopic>(
    "Computer Engineering Internship"
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot spam trap
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [localTime, setLocalTime] = useState("");

  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!profile.showLocalTime || !profile.timeZone) return;

    const updateTime = () => {
      setLocalTime(new Intl.DateTimeFormat("en", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: profile.timeZone.split(" ")[0],
      }).format(new Date()));
    };

    const initialUpdate = setTimeout(updateTime, 0);
    const timer = setInterval(updateTime, 60_000);
    return () => {
      clearTimeout(initialUpdate);
      clearInterval(timer);
    };
  }, [profile.showLocalTime, profile.timeZone]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const clearFieldError = (field: keyof FormErrors) => {
    setErrors((prev) => {
      if (!prev[field] && !prev.form) return prev;
      const next = { ...prev };
      delete next[field];
      delete next.form;
      return next;
    });
  };

  const validateForm = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (name.trim().length < 2) {
      nextErrors.name = "Please enter your full name (at least 2 characters).";
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (subject.trim().length < 4) {
      nextErrors.subject = "Please provide a brief subject line (at least 4 characters).";
    }
    if (message.trim().length < 20) {
      nextErrors.message =
        "Please include at least 20 characters describing your role, project, or question.";
    }
    return nextErrors;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validateForm();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: selectedTopic,
          name: name.trim(),
          email: email.trim(),
          organization: organization.trim() || undefined,
          subject: subject.trim(),
          message: message.trim(),
          website,
        }),
      });

      if (!response.ok) {
        const data = (await response
          .json()
          .catch(() => null)) as ContactApiErrorResponse | null;

        setErrors({
          ...(data?.fieldErrors ?? {}),
          form:
            data?.error ??
            "Unable to submit your inquiry right now. Please try again or email directly.",
        });
        return;
      }

      setSubmittedAt(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    } catch {
      setErrors({
        form: "Network error while sending your message. Please check your connection or email directly.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setName("");
    setEmail("");
    setOrganization("");
    setSubject("");
    setMessage("");
    setWebsite("");
    setErrors({});
    setSubmittedAt(null);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(directEmail);
      setCopiedEmail(true);
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => {
        setCopiedEmail(false);
        copyTimeoutRef.current = null;
      }, 2500);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <div className="contact-theme">
      <div className="contact-shell">
        <nav className="contact-breadcrumb" aria-label="Breadcrumb">
          <Link href="/" className="contact-back-link">
            <ArrowLeft aria-hidden="true" />
            Back to Home
          </Link>
        </nav>

        <ScrollReveal direction="down" duration={650}>
        <section className="contact-hero">
          <div className="contact-hero-copy">
            <p className="contact-eyebrow">
              <span aria-hidden="true">07</span>
              CONTACT &amp; COLLABORATION
            </p>
            <h1>
              Let&rsquo;s connect
              <br />
              <span>&amp; collaborate.</span>
            </h1>
            <p className="contact-hero-description">
              I&rsquo;m currently seeking a Computer Engineering internship.
              Send a message or reach out directly by email or phone.
            </p>
            <p className="contact-response-note">
              <Clock aria-hidden="true" />
              <span><strong>Response time:</strong> {profile.responseTime}</span>
            </p>
          </div>

          <div className="contact-orbit" aria-hidden="true">
            <span className="contact-orbit-grid" />
            <span className="contact-orbit-ring contact-orbit-ring-outer" />
            <span className="contact-orbit-ring contact-orbit-ring-inner" />
            <span className="contact-orbit-platform contact-orbit-platform-back" />
            <span className="contact-orbit-platform contact-orbit-platform-front" />
            <span className="contact-orbit-hub">CONTACT<br />HUB</span>
            <span className="contact-orbit-label contact-orbit-label-projects">PROJECTS</span>
            <span className="contact-orbit-label contact-orbit-label-research">RESEARCH</span>
            <span className="contact-orbit-label contact-orbit-label-teams">TEAMS</span>
            <span className="contact-orbit-node contact-orbit-node-one" />
            <span className="contact-orbit-node contact-orbit-node-two" />
          </div>
        </section>
        </ScrollReveal>

        <div className="contact-main-grid">
          <ScrollReveal as="aside" className="contact-sidebar">
            <section className="contact-card">
              <div className="contact-card-heading">
                <span className="contact-section-number">01</span>
                <div>
                  <p className="contact-section-kicker">GET IN TOUCH</p>
                  <h2>Direct contact</h2>
                </div>
              </div>

              <div className="contact-detail-list">
                <div className="contact-detail-item">
                  <span className="contact-detail-icon"><Mail aria-hidden="true" /></span>
                  <div className="contact-detail-copy">
                    <span>Email</span>
                    <div className="contact-email-row">
                      <a href={`mailto:${directEmail}`}>{directEmail}</a>
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        aria-label={copiedEmail ? "Email address copied" : "Copy email address"}
                        className="contact-copy-button"
                      >
                        {copiedEmail ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                        {copiedEmail ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="contact-detail-item">
                  <span className="contact-detail-icon"><Phone aria-hidden="true" /></span>
                  <div className="contact-detail-copy">
                    <span>Phone</span>
                    <p><a href={`tel:${profile.phone.replace(/\s+/g, "")}`}>{profile.phone}</a></p>
                  </div>
                </div>

                <div className="contact-detail-item">
                  <span className="contact-detail-icon"><MapPin aria-hidden="true" /></span>
                  <div className="contact-detail-copy">
                    <span>Location</span>
                    <p>{profile.address}</p>
                  </div>
                </div>

                <div className="contact-detail-item">
                  <span className="contact-detail-icon"><Sparkles aria-hidden="true" /></span>
                  <div className="contact-detail-copy">
                    <span>Seeking</span>
                    <p>{profile.availability}</p>
                  </div>
                </div>
                <div className="contact-detail-item">
                  <span className="contact-detail-icon"><Clock aria-hidden="true" /></span>
                  <div className="contact-detail-copy">
                    <span>Office hours · {profile.timeZone}</span>
                    <p>{profile.officeHours}{profile.showLocalTime && localTime && ` · Local time ${localTime}`}</p>
                  </div>
                </div>
              </div>

              <div className="contact-social-actions" aria-label="Direct social and contact links">
                {whatsappNumber && (
                  <a
                    className="contact-whatsapp-button"
                    href={`https://wa.me/${whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Chat with ${profile.phone} on WhatsApp`}
                  >
                    <WhatsAppIcon aria-hidden="true" />
                    <span>
                      <small>CHAT ON</small>
                      <strong>WhatsApp</strong>
                    </span>
                  </a>
                )}
                <div className="contact-social-icons" aria-label="Social profiles">
                  <a href={`mailto:${directEmail}`} aria-label={`Send email to ${directEmail}`}>
                    <Mail aria-hidden="true" />
                  </a>
                  {linkedInUrl && (
                    <a href={linkedInUrl} target="_blank" rel="noopener noreferrer" aria-label="Open LinkedIn profile">
                      <LinkedInIcon aria-hidden="true" />
                    </a>
                  )}
                  {githubUrl && (
                    <a href={githubUrl} target="_blank" rel="noopener noreferrer" aria-label="Open GitHub profile">
                      <GitHubIcon aria-hidden="true" />
                    </a>
                  )}
                  {facebookUrl && (
                    <a href={facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Open Facebook profile">
                      <FacebookIcon aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </section>

            {profile.calendar.bookingUrl && (
              <section className="contact-aside-card contact-booking-card">
                <div className="contact-aside-icon"><CalendarDays aria-hidden="true" /></div>
                <div>
                  <p className="contact-section-kicker">SCHEDULE A CONVERSATION</p>
                  <h3>{profile.calendar.provider || "Consultation booking"}</h3>
                  <p>Choose an available time through the scheduling calendar.</p>
                  {profile.bookingSlots.some((slot) => slot.enabled) && (
                    <ul className="contact-booking-slots">
                      {profile.bookingSlots.filter((slot) => slot.enabled).map((slot) => <li key={slot.id}>{slot.label}</li>)}
                    </ul>
                  )}
                  <a className="contact-booking-link" href={profile.calendar.bookingUrl} target="_blank" rel="noopener noreferrer">Open booking calendar <ExternalLink aria-hidden="true" /></a>
                </div>
              </section>
            )}

            <section className="contact-aside-card">
              <div className="contact-aside-icon"><ShieldCheck aria-hidden="true" /></div>
              <div>
                <p className="contact-section-kicker">DIRECT INQUIRY</p>
                <h3>Your message goes straight to the form.</h3>
                <p>
                  Share the internship or project details and any timeline or
                  technical context that would help.
                </p>
              </div>
            </section>
          </ScrollReveal>

          <ScrollReveal>
          <section className="contact-form-card" aria-label="Direct inquiry form">
            <div className="contact-form-heading">
              <span className="contact-form-heading-icon"><MessageSquare aria-hidden="true" /></span>
              <div>
                <p className="contact-section-kicker">02 / SEND AN INQUIRY</p>
                <h2>Send a message</h2>
                <p>Choose a topic and share a few details to get started.</p>
              </div>
            </div>

            {submittedAt ? (
              <div className="contact-success" role="status" aria-live="polite">
                <span className="contact-success-icon"><CheckCircle2 aria-hidden="true" /></span>
                <div>
                  <h3>Inquiry received</h3>
                  <p>
                    Thank you, <strong>{name}</strong>. Your <strong>{selectedTopic}</strong>{" "}
                    message about &ldquo;{subject}&rdquo; has been saved for review.
                    A reply will be sent to <strong>{email}</strong>.
                  </p>
                  <div className="contact-success-actions">
                    <button type="button" onClick={handleReset} className="contact-submit-button">
                      Send another inquiry
                    </button>
                    <Link href="/projects" className="contact-secondary-button">
                      Explore projects <ArrowRight aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="contact-form">
                {errors.form && (
                  <div role="alert" className="contact-form-error">
                    <AlertCircle aria-hidden="true" />
                    <span>{errors.form}</span>
                  </div>
                )}

                <div className="contact-honeypot" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(event) => setWebsite(event.target.value)}
                  />
                </div>

                <fieldset className="contact-topic-fieldset">
                  <legend>Inquiry type</legend>
                  <div className="contact-topic-options">
                    {INQUIRY_TOPICS.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        aria-pressed={selectedTopic === topic}
                        onClick={() => setSelectedTopic(topic)}
                        className={`contact-topic-option${selectedTopic === topic ? " is-active" : ""}`}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className="contact-field-grid">
                  <div className="contact-field">
                    <label htmlFor="contact-name">Your name <span>*</span></label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? "contact-name-error" : undefined}
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        clearFieldError("name");
                      }}
                      placeholder="Alex Rivera"
                      className="contact-input"
                    />
                    {errors.name && <p id="contact-name-error" className="contact-field-error">{errors.name}</p>}
                  </div>

                  <div className="contact-field">
                    <label htmlFor="contact-email">Your email address <span>*</span></label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? "contact-email-error" : undefined}
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        clearFieldError("email");
                      }}
                      placeholder="alex@company.com"
                      className="contact-input"
                    />
                    {errors.email && <p id="contact-email-error" className="contact-field-error">{errors.email}</p>}
                  </div>
                </div>

                <div className="contact-field-grid">
                  <div className="contact-field">
                    <label htmlFor="contact-org">College or organization <span className="contact-optional">(optional)</span></label>
                    <input
                      id="contact-org"
                      name="organization"
                      type="text"
                      autoComplete="organization"
                      value={organization}
                      onChange={(event) => setOrganization(event.target.value)}
                      placeholder="Your organization"
                      className="contact-input"
                    />
                  </div>

                  <div className="contact-field">
                    <label htmlFor="contact-subject">Subject <span>*</span></label>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      required
                      aria-invalid={Boolean(errors.subject)}
                      aria-describedby={errors.subject ? "contact-subject-error" : undefined}
                      value={subject}
                      onChange={(event) => {
                        setSubject(event.target.value);
                        clearFieldError("subject");
                      }}
                      placeholder="What would you like to discuss?"
                      className="contact-input"
                    />
                    {errors.subject && <p id="contact-subject-error" className="contact-field-error">{errors.subject}</p>}
                  </div>
                </div>

                <div className="contact-field">
                  <div className="contact-message-label-row">
                    <label htmlFor="contact-message">Your message <span>*</span></label>
                    <span>{message.length} / 2000</span>
                  </div>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    required
                    maxLength={2000}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? "contact-message-error" : undefined}
                    value={message}
                    onChange={(event) => {
                      setMessage(event.target.value);
                      clearFieldError("message");
                    }}
                    placeholder="Share details about the role, project, goals, or timeline..."
                    className="contact-input contact-textarea"
                  />
                  {errors.message && <p id="contact-message-error" className="contact-field-error">{errors.message}</p>}
                </div>

                <div className="contact-form-footer">
                  <p><ShieldCheck aria-hidden="true" />Direct inquiry, no third-party mailing lists.</p>
                  <button type="submit" disabled={isSubmitting} className="contact-submit-button">
                    <Send aria-hidden="true" />
                    {isSubmitting ? "Sending..." : "Send message"}
                  </button>
                </div>
              </form>
            )}
          </section>
          </ScrollReveal>
        </div>

        <section className="contact-process-section">
          <ScrollReveal className="contact-process-heading">
            <p className="contact-section-kicker">HOW IT WORKS</p>
            <h2>Start a conversation</h2>
          </ScrollReveal>
          <div className="contact-process-grid">
            {(profile.workflow.length ? profile.workflow : [
              { id: "topic", title: "Choose a topic", subtitle: "", description: "Select the inquiry type that best fits your message.", assetTitle: "", assetFormat: "", assetUrl: "" },
              { id: "context", title: "Share context", subtitle: "", description: "Include goals, technical details, and any useful timeline.", assetTitle: "", assetFormat: "", assetUrl: "" },
              { id: "email", title: "Continue by email", subtitle: "", description: "Your reply will go to the email address provided in the form.", assetTitle: "", assetFormat: "", assetUrl: "" },
            ]).map((step, index) => (
              <ScrollReveal
                as="article"
                className="contact-process-card"
                key={step.id}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                {step.subtitle && <strong>{step.subtitle}</strong>}
                <p>{step.description}</p>
                {step.assetUrl && <a className="contact-process-download" href={step.assetUrl} target="_blank" rel="noopener noreferrer"><Download aria-hidden="true" />{step.assetTitle || `Download ${step.assetFormat || "resource"}`}</a>}
              </ScrollReveal>
            ))}
          </div>
        </section>

        {(visibleLinks.length > 0 || visibleAssets.length > 0) && (
          <section className="contact-extra-resources">
            {visibleLinks.length > 0 && <div>
              <p className="contact-section-kicker">CONNECT ELSEWHERE</p>
              <h2>Platforms &amp; collaboration links</h2>
              <div className="contact-extra-grid">{visibleLinks.map((item) => (
                <a className="contact-extra-card" href={item.url} key={item.id} target="_blank" rel="noopener noreferrer">
                  <span>{item.platform}</span><strong>{item.title}</strong>{item.category && <small>{item.category}</small>}<ExternalLink aria-hidden="true" />
                </a>
              ))}</div>
            </div>}
            {visibleAssets.length > 0 && <div>
              <p className="contact-section-kicker">PUBLIC RESOURCES</p>
              <h2>Contact &amp; collaboration assets</h2>
              <div className="contact-extra-grid">{visibleAssets.map((item) => (
                <a className="contact-extra-card" href={item.url} key={item.id} target="_blank" rel="noopener noreferrer">
                  <FileText aria-hidden="true" /><strong>{item.title}</strong><small>{item.format}</small><Download aria-hidden="true" />
                </a>
              ))}</div>
            </div>}
          </section>
        )}
      </div>
    </div>
  );
}