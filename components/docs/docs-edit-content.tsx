"use client";
import type { JSONContent } from "@tiptap/core";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { LayeredCard } from "@/components/common/layered-card";
import { TiptapEditor } from "@/components/docs/tiptap-editor";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { fetchDocByTarget } from "@/features/resource/api";
import { useUpdateDocByTarget } from "@/features/resource/queries";
import type { DocDetailResponse, DocStatus } from "@/features/resource/types";

import { useDocsEdit } from "./docs-edit-context";
import { resolveDocTarget } from "./docs-utils";
import type { TocItem } from "./toc-utils";
interface DocsEditContentProps {
  resourceId: string;
}
/* ---------------------------------------------------------------------------
 * Helpers
 * --------------------------------------------------------------------------*/
const parseDocContent = (content: unknown): JSONContent | string => {
  if (typeof content === "string") {
    try {
      return JSON.parse(content) as JSONContent;
    } catch {
      return content;
    }
  }
  return content as JSONContent;
};
const serializeContent = (content: JSONContent | string): string =>
  typeof content === "string" ? content : JSON.stringify(content);
const fetchAndParseContent = async (
  resourceId: string,
  selectedDoc: string
) => {
  const target = resolveDocTarget(selectedDoc);
  const data = await fetchDocByTarget(resourceId, target);
  const parsedContent = parseDocContent(data.content);
  return {
    parsedContent,
    revision: data.revision,
    serialized: serializeContent(parsedContent),
    status: data.status,
  };
};
const fetchAndParseContentSafely = async (
  resourceId: string,
  selectedDoc: string
) => {
  try {
    return await fetchAndParseContent(resourceId, selectedDoc);
  } catch {
    return null;
  }
};
/* ---------------------------------------------------------------------------
 * Hooks
 * --------------------------------------------------------------------------*/
const useDocContent = (resourceId: string, selectedDoc: string | null) => {
  const [isLoading, setIsLoading] = useState(false);
  const [contentJson, setContentJson] = useState<JSONContent | string>("");
  const [metadata, setMetadata] = useState({
    error: false,
    initialContentString: "",
    key: null as string | null,
    revision: undefined as number | undefined,
    savedStatus: "draft" as DocStatus,
    status: "draft" as DocStatus,
  });
  const [loadAttempt, setLoadAttempt] = useState(0);
  useEffect(() => {
    if (!selectedDoc) {
      setContentJson("");
      setMetadata((previous) => ({
        ...previous,
        initialContentString: "",
        key: null,
      }));
      return;
    }
    let cancelled = false;
    const loadContent = async () => {
      setIsLoading(true);
      setMetadata((previous) => ({ ...previous, error: false }));
      const loaded = await fetchAndParseContentSafely(resourceId, selectedDoc);
      if (cancelled) {
        return;
      }
      if (loaded) {
        setContentJson(loaded.parsedContent);
        setMetadata({
          error: false,
          initialContentString: loaded.serialized,
          key: selectedDoc,
          revision: loaded.revision,
          savedStatus: loaded.status,
          status: loaded.status,
        });
      } else {
        setMetadata((previous) => ({ ...previous, error: true }));
      }
      setIsLoading(false);
    };
    loadContent();
    return () => {
      cancelled = true;
    };
  }, [resourceId, selectedDoc, loadAttempt]);
  const currentContentString = serializeContent(contentJson);
  const isDirty =
    currentContentString !== metadata.initialContentString ||
    metadata.status !== metadata.savedStatus;
  return {
    contentJson,
    handleContentChange: setContentJson,
    handleRetry: () => setLoadAttempt((attempt) => attempt + 1),
    handleStatus: (event: React.ChangeEvent<HTMLSelectElement>) =>
      setMetadata((previous) => ({
        ...previous,
        status: event.target.value as DocStatus,
      })),
    isDirty,
    isLoading: isLoading || (!metadata.error && metadata.key !== selectedDoc),
    metadata,
    saved: (data: DocDetailResponse, serialized: string) => {
      setMetadata((previous) =>
        previous.key === selectedDoc
          ? {
              ...previous,
              initialContentString: serialized,
              revision: data.revision,
              savedStatus: data.status,
            }
          : previous
      );
    },
  };
};
const useDocSaveHandler = ({
  contentJson,
  resourceId,
  selectedDoc,
  revision,
  status,
  onSaved,
}: {
  revision: number | undefined;
  status: DocStatus;
  onSaved: (data: DocDetailResponse, serialized: string) => void;
  contentJson: JSONContent | string;
  resourceId: string;
  selectedDoc: string | null;
}) => {
  const t = useTranslations("docs.sidebar.docsEditNav");
  const router = useRouter();
  const updateDocMutation = useUpdateDocByTarget(resourceId);
  const showSaveSuccess = useCallback(() => {
    toastManager.add({
      description: t("saveSuccessDesc", { defaultMessage: "文档内容已更新" }),
      title: t("saveSuccessTitle", { defaultMessage: "已保存" }),
      type: "success",
    });
  }, [t]);
  const showSaveError = useCallback(() => {
    toastManager.add({
      description: t("saveErrorDesc", { defaultMessage: "请稍后重试" }),
      title: t("saveErrorTitle", { defaultMessage: "保存失败" }),
      type: "error",
    });
  }, [t]);
  const handleSave = useCallback(async () => {
    if (!selectedDoc) {
      return;
    }
    try {
      const target = resolveDocTarget(selectedDoc);
      const serialized = serializeContent(contentJson);
      const updated = await updateDocMutation.mutateAsync({
        payload: { content: serialized, expected_revision: revision, status },
        target,
      });
      onSaved(updated, serialized);
      router.refresh();
      showSaveSuccess();
    } catch {
      showSaveError();
    }
  }, [
    contentJson,
    revision,
    status,
    onSaved,
    router,
    selectedDoc,
    showSaveError,
    showSaveSuccess,
    updateDocMutation,
  ]);
  return { handleSave, isSaving: updateDocMutation.isPending, t };
};
/* ---------------------------------------------------------------------------
 * Component
 * --------------------------------------------------------------------------*/
const DraftLoadState = ({
  error,
  onRetry,
  t,
}: {
  error: boolean;
  onRetry: () => void;
  t: ReturnType<typeof useTranslations<"docs.sidebar.docsEditNav">>;
}) => (
  <LayeredCard>
    <LayeredCard.Content>
      <p role={error ? "alert" : undefined}>
        {t(error ? "loadError" : "loading")}
      </p>
      {error ? <Button onClick={onRetry}>{t("retry")}</Button> : null}
    </LayeredCard.Content>
  </LayeredCard>
);
export const DocsEditContent = ({ resourceId }: DocsEditContentProps) => {
  const { selectedDoc, setTocItems } = useDocsEdit();
  const draft = useDocContent(resourceId, selectedDoc);
  const { handleSave, isSaving, t } = useDocSaveHandler({
    contentJson: draft.contentJson,
    onSaved: draft.saved,
    resourceId,
    revision: draft.metadata.revision,
    selectedDoc,
    status: draft.metadata.status,
  });
  const handleTocChange = useCallback(
    (items: TocItem[]) => setTocItems(items),
    [setTocItems]
  );
  // 文档页面编辑（包括 Fixed Section 和普通文档）
  if (selectedDoc) {
    if (draft.metadata.error || draft.isLoading) {
      return (
        <DraftLoadState
          error={draft.metadata.error}
          onRetry={draft.handleRetry}
          t={t}
        />
      );
    }
    return (
      <LayeredCard className="h-full">
        <LayeredCard.Content className="flex h-full flex-col gap-3 p-0 lg:p-0">
          <label
            className="flex items-center gap-2 p-3"
            htmlFor="document-publication-state"
          >
            {t("publicationState")}
            <select
              id="document-publication-state"
              value={draft.metadata.status}
              onChange={draft.handleStatus}
              className="rounded border bg-background p-1"
            >
              <option value="draft">{t("draft")}</option>
              <option value="published">{t("published")}</option>
              <option value="archived">{t("archived")}</option>
            </select>
          </label>
          <TiptapEditor
            content={draft.contentJson}
            onChange={draft.handleContentChange}
            onSave={handleSave}
            onTocChange={handleTocChange}
            saveDisabled={!draft.isDirty || isSaving}
            saveLabel={
              isSaving
                ? t("saving", { defaultMessage: "保存中..." })
                : t("save", { defaultMessage: "保存" })
            }
          />
        </LayeredCard.Content>
      </LayeredCard>
    );
  }
  // 未选择文档时显示提示
  return (
    <LayeredCard>
      <LayeredCard.Content>
        <div className="flex h-96 items-center justify-center text-muted-foreground">
          {t("selectToEdit")}
        </div>
      </LayeredCard.Content>
    </LayeredCard>
  );
};
