export default function SiteLogo({ className }: { className: string }) {
  return (
    <img
      src={import.meta.env.BASE_URL + "logo.svg?v=lc-ic"}
      alt=""
      width={615}
      height={808}
      className={`block ${className}`}
    />
  );
}
