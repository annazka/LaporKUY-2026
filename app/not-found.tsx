import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container page empty">
      <h1>Page not found.</h1>
      <p>Check the page address.</p>
      <Link className="button" href="/">
        Back to home
      </Link>
    </div>
  );
}
