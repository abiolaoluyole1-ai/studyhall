import JoinForm from "./JoinForm";

export const metadata = { title: "Join a class" };

export default function JoinPage() {
  return (
    <section className="glow-hero min-h-[75vh]">
      <div className="mx-auto max-w-md px-5 py-14"><JoinForm /></div>
    </section>
  );
}
