import { PageHeader } from "@/components/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FirstTest } from "./first-test";
import { letterTests } from "./letter-tests";
import { LetterTestSection } from "./letter-test";
import { TestHistory } from "./history";

export default function Page() {
  // Newest first. The letter tests come from evals/*/summary.json, the earlier test from the app data.
  const tests = letterTests();
  return (
    <>
      <PageHeader title="Test results" wide>
        Lacuna against a naive prompt, the one line a person would type, on three sets of 12 synthetic claims the engine had never seen. The review notice and time limit are not counted, because the naive prompt had no contact list. The first run used 8 claims and a one-call prompt with Lacuna&apos;s rules.
      </PageHeader>
      <div className="flex w-full min-w-0 flex-col gap-8 px-4 pb-12 md:px-8">
        <TestHistory tests={tests} />
        <Tabs defaultValue={tests[0]?.id ?? "first"} className="gap-5">
          <TabsList variant="line" data-tour="test-tabs" className="h-auto w-full justify-start gap-1 overflow-x-auto border-b pb-1.5 [scrollbar-width:none]">
            {tests.map((t) => (
              <TabsTrigger key={t.id} value={t.id} className="flex-none px-3 py-1.5 text-base">{t.label}</TabsTrigger>
            ))}
            <TabsTrigger value="first" className="flex-none px-3 py-1.5 text-base">First run</TabsTrigger>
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
