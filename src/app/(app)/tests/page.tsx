import { PageHeader } from "@/components/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import summary from "@/features/tests/summary.json";
import { FirstTest } from "./first-test";
import { letterTests } from "./letter-tests";
import { LetterTestSection } from "./letter-test";

export default function Page() {
  // Newest first. The letter tests come from evals/*/summary.json, the earlier test from the app data.
  const tests = letterTests();
  return (
    <>
      <PageHeader title="Test results">
        Lacuna against one plain prompt, on synthetic claims. One test at a time, the newest first.
      </PageHeader>
      <div className="flex w-full min-w-0 flex-col gap-10 px-4 pb-12 md:px-8">
        <Tabs defaultValue={tests[0]?.id ?? "first"} className="gap-5">
          <TabsList variant="line" className="h-auto w-full justify-start gap-1 border-b pb-1.5">
            {tests.map((t) => (
              <TabsTrigger key={t.id} value={t.id} className="flex-none px-3 py-1.5 text-base">{t.label}</TabsTrigger>
            ))}
            <TabsTrigger value="first" className="flex-none px-3 py-1.5 text-base">{summary.claims.length} claims, first test</TabsTrigger>
          </TabsList>
          {tests.map((t) => (
            <TabsContent key={t.id} value={t.id} className="text-base">
              <LetterTestSection test={t} />
            </TabsContent>
          ))}
          <TabsContent value="first" className="text-base">
            <FirstTest />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
