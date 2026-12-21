import { PageHeader } from "@/components/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
      <div className="flex w-full max-w-5xl min-w-0 flex-col gap-10 px-4 pb-12 md:px-8">
        <Tabs defaultValue={tests[0]?.id ?? "first"} className="gap-5">
          <TabsList variant="line" className="h-auto w-full justify-start gap-1 border-b pb-1.5">
            {tests.map((t) => (
              <TabsTrigger key={t.id} value={t.id} className="flex-none px-3 py-1.5 text-base">{t.label}</TabsTrigger>
            ))}
            <TabsTrigger value="first" className="flex-none px-3 py-1.5 text-base">First test</TabsTrigger>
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
        <p className="max-w-prose text-sm text-muted-foreground">
          Paintings, all public domain: J. M. W. Turner, <a href="https://clevelandart.org/art/1942.647" className="text-link underline underline-offset-2">The Burning of the Houses of Lords and Commons</a>, 1835. Hans Holbein the Younger, The Merchant Georg Gisze, 1532. Johannes Vermeer, Woman Reading a Letter, about 1663. Gerard ter Borch, <a href="https://www.metmuseum.org/art/collection/search/435714" className="text-link underline underline-offset-2">Curiosity</a>, about 1660.
        </p>
      </div>
    </>
  );
}
