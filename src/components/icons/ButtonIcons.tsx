export type ButtonIconName =
  | "add"
  | "ai"
  | "quick"
  | "import"
  | "export"
  | "download"
  | "upload"
  | "settings"
  | "schedule"
  | "send"
  | "print"
  | "receive"
  | "card"
  | "list"
  | "filter";

export function ButtonIcon({ name }: { name: ButtonIconName }) {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths(name)}
    </svg>
  );
}

function paths(name: ButtonIconName) {
  switch (name) {
    case "add":
      return <path d="M12 5v14M5 12h14" />;
    case "ai":
      return (
        <>
          <path d="M10 4.5 11.6 9a2 2 0 0 0 1.2 1.2l4.5 1.6-4.5 1.6a2 2 0 0 0-1.2 1.2L10 19l-1.6-4.4a2 2 0 0 0-1.2-1.2L2.7 11.8l4.5-1.6A2 2 0 0 0 8.4 9L10 4.5Z" />
          <path d="M18.5 3v4M16.5 5h4M19 16v3M17.5 17.5h3" />
        </>
      );
    case "quick":
      return <path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" />;
    case "import":
      return (
        <>
          <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
          <path d="M5 19h14" />
        </>
      );
    case "export":
      return (
        <>
          <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
          <path d="M5 19h14" />
        </>
      );
    case "download":
      return (
        <>
          <path d="M14 3.5H7a1.5 1.5 0 0 0-1.5 1.5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8L14 3.5Z" />
          <path d="M12 10.5v6M9.5 14l2.5 2.5 2.5-2.5" />
        </>
      );
    case "upload":
      return (
        <>
          <path d="M14 3.5H7a1.5 1.5 0 0 0-1.5 1.5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8L14 3.5Z" />
          <path d="M12 16.5v-6M9.5 13l2.5-2.5 2.5 2.5" />
        </>
      );
    case "settings":
      return (
        <>
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="17" r="2" />
        </>
      );
    case "schedule":
      return (
        <>
          <rect x="4" y="5" width="16" height="15" rx="2" />
          <path d="M8 3v4M16 3v4M4 10h16" />
        </>
      );
    case "send":
      return <path d="M20.5 3.5 10 14M20.5 3.5 14 20.5l-4-6.5-6.5-4 17-6.5Z" />;
    case "print":
      return (
        <>
          <path d="M7 9V4h10v5" />
          <rect x="4" y="9" width="16" height="7" rx="1.5" />
          <path d="M7 14h10v6H7v-6Z" />
        </>
      );
    case "receive":
      return (
        <>
          <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7Z" />
          <path d="M12 8v6M9.5 11.5 12 14l2.5-2.5" />
        </>
      );
    case "card":
      return (
        <>
          <rect x="3" y="6" width="18" height="12" rx="2" />
          <path d="M3 10h18M7 14.5h4" />
        </>
      );
    case "list":
      return <path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01" />;
    case "filter":
      return <path d="M4 6h16M7 12h10M10 18h4" />;
  }
}
