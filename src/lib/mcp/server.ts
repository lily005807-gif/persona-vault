import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getPersonasByUser, createPersona } from "@/lib/db/queries/personas";
import { getContactsByUser, createContact } from "@/lib/db/queries/contacts";
import { getContactPersonasByPersona } from "@/lib/db/queries/contact-personas";
import { getEventsByContact, createEvent } from "@/lib/db/queries/events";

export function buildMcpServer(userId: string): McpServer {
  const server = new McpServer({
    name: "persona-vault",
    version: "1.0.0",
  });

  // ── list_personas ──────────────────────────────────────────────
  server.registerTool(
    "list_personas",
    { description: "List all virtual identity personas for the current user." },
    async () => {
      const personas = await getPersonasByUser(userId);
      return {
        content: [{ type: "text", text: JSON.stringify(personas, null, 2) }],
      };
    }
  );

  // ── create_persona ─────────────────────────────────────────────
  server.registerTool(
    "create_persona",
    {
      description: "Create a new virtual identity persona.",
      inputSchema: {
        name: z.string().describe("True name for internal identification"),
        type: z.enum(["daily", "dating", "work", "larp", "other"]).describe("Persona scenario type"),
        alias: z.string().optional().describe("Public nickname / alias used in this persona"),
        occupation: z.string().optional().describe("Fake occupation"),
        city: z.string().optional().describe("Fake city of residence"),
        age: z.string().optional().describe("Fake age"),
        backstory: z.string().optional().describe("Background story or persona notes"),
        badge: z.string().optional().describe("Secrecy label e.g. Classified / Restricted"),
      },
    },
    async ({ name, type, alias, occupation, city, age, backstory, badge }) => {
      const persona = await createPersona(userId, {
        name,
        type,
        alias: alias ?? null,
        occupation: occupation ?? null,
        city: city ?? null,
        age: age ?? null,
        backstory: backstory ?? null,
        badge: badge ?? null,
        color: "#0066FF",
        customFields: "[]",
        faction: null,
        personality: null,
      });
      return {
        content: [{ type: "text", text: JSON.stringify(persona, null, 2) }],
      };
    }
  );

  // ── list_contacts ──────────────────────────────────────────────
  server.registerTool(
    "list_contacts",
    {
      description: "List all contacts for the current user (global, not per-persona).",
    },
    async () => {
      const contacts = await getContactsByUser(userId);
      return { content: [{ type: "text", text: JSON.stringify(contacts, null, 2) }] };
    }
  );

  // ── list_contacts_by_persona ────────────────────────────────────
  server.registerTool(
    "list_contacts_by_persona",
    {
      description: "List all contacts linked to a specific persona.",
      inputSchema: {
        personaId: z.number().int().positive().describe("ID of the persona"),
      },
    },
    async ({ personaId }) => {
      const data = await getContactPersonasByPersona(personaId, userId);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  // ── add_contact ────────────────────────────────────────────────
  server.registerTool(
    "add_contact",
    {
      description: "Create a new global contact.",
      inputSchema: {
        name: z.string().describe("Contact name"),
        relation: z.string().optional(),
        context: z.string().optional(),
      },
    },
    async ({ name, relation, context }) => {
      const contact = await createContact(userId, {
        name, relation: relation ?? "stranger", context: context ?? null,
        avatar: null, phone: null, email: null, company: null, city: null,
        birthday: null, tags: null, privateNotes: null, wechat: null, instagram: null,
      });
      return { content: [{ type: "text", text: JSON.stringify(contact, null, 2) }] };
    }
  );

  // ── get_events ──────────────────────────────────────────────────
  server.registerTool(
    "get_events",
    {
      description: "Get all timeline events for a contact.",
      inputSchema: {
        contactId: z.number().int().positive().describe("ID of the contact"),
      },
    },
    async ({ contactId }) => {
      const evts = await getEventsByContact(contactId, userId);
      return { content: [{ type: "text", text: JSON.stringify(evts, null, 2) }] };
    }
  );

  // ── add_event ───────────────────────────────────────────────────
  server.registerTool(
    "add_event",
    {
      description: "Add a timeline event (note, anniversary, item exchange, incident) to a contact.",
      inputSchema: {
        contactId: z.number().int().positive(),
        type: z.enum(["note", "anniversary", "item", "incident"]).optional(),
        content: z.string().describe("Event content or note text"),
        personaId: z.string().optional(),
        eventDate: z.string().optional(),
      },
    },
    async ({ contactId, type, content, personaId, eventDate }) => {
      const evt = await createEvent(userId, {
        contactId, type: type ?? "note", content,
        personaId: personaId ?? null, aiHint: null,
        eventDate: eventDate ?? null, itemName: null, itemDirection: null,
      });
      return { content: [{ type: "text", text: JSON.stringify(evt, null, 2) }] };
    }
  );

  return server;
}
