import ClassShell from "@/routes/recorded-classes/components/ClassShell";

export default async function ClassLayout({ children, params }) {
  const { id } = await params;
  return (
    <ClassShell key={id} classId={id}>
      {children}
    </ClassShell>
  );
}
