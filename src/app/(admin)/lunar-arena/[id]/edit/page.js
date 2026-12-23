import TournamentForm from "@/routes/lunar-arena/TournamentForm";

export default async function Page({ params }) {
  const { id } = await params;
  return <TournamentForm id={id} />;
}
