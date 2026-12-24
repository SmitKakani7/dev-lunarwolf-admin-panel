import TournamentDetail from "@/routes/lunar-arena/TournamentDetail";

export default async function Page({ params }) {
  const { id } = await params;
  return <TournamentDetail id={id} />;
}
