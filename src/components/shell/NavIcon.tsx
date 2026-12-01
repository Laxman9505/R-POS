export function NavIcon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths(name)}
    </svg>
  );
}

function paths(name: string) {
  switch (name) {
    case "Overview":
      return (
        <>
          <rect x="4" y="4" width="6" height="6" rx="1" />
          <rect x="14" y="4" width="6" height="6" rx="1" />
          <rect x="4" y="14" width="6" height="6" rx="1" />
          <rect x="14" y="14" width="6" height="6" rx="1" />
        </>
      );
    case "Sales":
      return (
        <>
          <path d="M7 4h10v16l-2-1.2L13 20l-2-1.2L9 20l-2-1.2L5 20V4h2Z" />
          <path d="M9 9h6M9 13h6" />
        </>
      );
    case "Products":
      return (
        <>
          <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7Z" />
          <path d="M12 12 4.5 8.2M12 12l7.5-3.8M12 12v8" />
        </>
      );
    case "Head office":
      return (
        <>
          <path d="M4 20V8l8-4 8 4v12" />
          <path d="M9 20v-5h6v5M4 20h16" />
          <path d="M9 10h.01M15 10h.01" />
        </>
      );
    case "Categories":
      return (
        <>
          <path d="M5 7h14M5 12h14M5 17h10" />
        </>
      );
    case "Brands":
      return (
        <>
          <path d="M4 12.5 11.5 5H19v7.5L11.5 20 4 12.5Z" />
          <circle cx="15.5" cy="8.5" r="1" fill="currentColor" stroke="none" />
        </>
      );
    case "Suppliers":
      return (
        <>
          <path d="M3 7h11v8H3V7Z" />
          <path d="M14 10h4l3 3v2h-7v-5Z" />
          <circle cx="7" cy="17.5" r="1.5" />
          <circle cx="17" cy="17.5" r="1.5" />
        </>
      );
    case "Inventory":
      return (
        <>
          <path d="M4 20V9l8-5 8 5v11" />
          <path d="M8 20v-7h8v7" />
          <path d="M8 16.5h8" />
        </>
      );
    case "Labels & barcodes":
      return (
        <>
          <rect x="3.5" y="5" width="17" height="14" rx="2" />
          <path d="M7 9v6M9.5 9v6M12 9v6M15.5 9v6M17.5 9v6" />
        </>
      );
    case "Bulk sales price change":
      return (
        <>
          <path d="M12 3v18" />
          <path d="M16 7.5c0-1.7-1.8-3-4-3s-4 1.3-4 3 1.8 2.6 4 3 4 1.4 4 3.2-1.8 3-4 3-4-1.3-4-3" />
        </>
      );
    case "Loyalty & gift cards":
      return (
        <>
          <rect x="3.5" y="8" width="17" height="12" rx="2" />
          <path d="M3.5 12h17M12 8v12" />
          <path d="M12 8c-1.5-3-5-3.5-5-1.2C7 8 9.5 8 12 8c2.5 0 5 0 5-1.2 0-2.3-3.5-1.8-5 1.2z" />
        </>
      );
    case "Promotions":
      return (
        <>
          <path d="M4 12.5V5a1 1 0 0 1 1-1h7.5L20 11.5 12.5 19 4 12.5z" />
          <circle cx="8.5" cy="8.5" r="1.3" />
        </>
      );
    case "Customers":
      return (
        <>
          <circle cx="9" cy="9" r="2.5" />
          <path d="M4.5 18a4.5 4.5 0 0 1 9 0" />
          <circle cx="16" cy="9.5" r="2" />
          <path d="M15 18a4 4 0 0 1 4.5-3.2" />
        </>
      );
    case "Staff":
      return (
        <>
          <circle cx="12" cy="8" r="3" />
          <path d="M6 19a6 6 0 0 1 12 0" />
        </>
      );
    case "Settings":
      return (
        <>
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      );
    case "Devices":
      return (
        <>
          <rect x="4" y="5" width="16" height="11" rx="1.5" />
          <path d="M9 20h6M12 16v4" />
        </>
      );
    case "Reports":
      return (
        <>
          <path d="M5 19V5M5 19h14" />
          <path d="M8 15v-3M12 15V8M16 15v-5" />
        </>
      );
    case "Platform":
      return (
        <>
          <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3Z" />
          <path d="M9 12l2 2 4-4" />
        </>
      );
    default:
      return <circle cx="12" cy="12" r="3" />;
  }
}
