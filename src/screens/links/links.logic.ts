import type { CreateLinkInput, LinkRecord, UpdateLinkInput } from "@/data";

export type LinkFilter = "all" | "favorites";

export type LinkForm = {
  title: string;
  url: string;
  description: string;
  isFavorite: boolean;
  groupId: string | null;
};

export type LinkCommands = {
  create(input: CreateLinkInput): Promise<LinkRecord>;
  update(id: string, input: UpdateLinkInput): Promise<LinkRecord | null>;
  softDelete(id: string): Promise<boolean>;
};

export const EMPTY_LINK_FORM: LinkForm = {
  title: "",
  url: "",
  description: "",
  isFavorite: false,
  groupId: null,
};

export function getLinkForm(link?: LinkRecord | null, defaultGroupId: string | null = null): LinkForm {
  if (!link) return { ...EMPTY_LINK_FORM, groupId: defaultGroupId };
  return {
    title: link.title,
    url: link.url,
    description: link.description ?? "",
    isFavorite: link.isFavorite,
    groupId: link.groupId,
  };
}

export function filterLinks(
  links: readonly LinkRecord[],
  search: string,
): LinkRecord[] {
  const query = search.trim().toLocaleLowerCase();
  if (!query) return [...links];
  return links.filter((link) =>
    `${link.title} ${link.url} ${link.description ?? ""}`
      .toLocaleLowerCase()
      .includes(query),
  );
}

export function toLinkInput(form: LinkForm): CreateLinkInput {
  return {
    title: form.title,
    url: form.url,
    description: form.description,
    isFavorite: form.isFavorite,
    groupId: form.groupId,
  };
}

export async function saveLink(
  repository: LinkCommands,
  form: LinkForm,
  editingLink?: LinkRecord | null,
): Promise<"created" | "updated"> {
  const input = toLinkInput(form);
  if (editingLink) {
    await repository.update(editingLink.id, input);
    return "updated";
  }

  await repository.create(input);
  return "created";
}

export async function toggleLinkFavorite(
  repository: LinkCommands,
  link: LinkRecord,
): Promise<void> {
  await repository.update(link.id, { isFavorite: !link.isFavorite });
}

export async function deleteLink(
  repository: LinkCommands,
  link: LinkRecord,
): Promise<boolean> {
  return repository.softDelete(link.id);
}
