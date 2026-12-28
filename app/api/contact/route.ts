import { submit } from "@/lib/contact-server";

export async function POST(request: Request) {
  return submit(request, process.env, fetch, event => {
    console.error("contact.unavailable", event);
  });
}
