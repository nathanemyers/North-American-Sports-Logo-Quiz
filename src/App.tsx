import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function App() {
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center p-4">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className="text-2xl font-semibold">Letter Logo Quiz</h1>
          </CardTitle>
          <CardDescription>
            Name the team from its single-letter logo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p>The quiz is not built yet.</p>
        </CardContent>
      </Card>
    </main>
  )
}
