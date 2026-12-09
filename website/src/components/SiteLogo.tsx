export default function SiteLogo({ className }: { className: string }) {
  return (
    <img
      src={import.meta.env.BASE_URL + "site-logo.webp"}
      alt=""
      decoding="async"
      width={768}
      height={768}
      className={`block mix-blend-multiply ${className}`}
    />
  );
}
