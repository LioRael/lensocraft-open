"use client";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useCallback, useRef, useState } from "react";
import type { ChangeEvent } from "react";

import { getUploadLimits, uploadResourceFile } from "@/features/resource/api";
import type { Resource, UploadedResourceFile } from "@/features/resource/types";

const useUploadLimit = () => {
  const limits = useQuery({
    queryFn: getUploadLimits,
    queryKey: ["upload-limits"],
    staleTime: 60_000,
  });
  return limits.data?.upload_max_bytes ?? 16 * 1024 * 1024;
};
export const useVersionFile = (resource: Resource) => {
  const maxBytes = useUploadLimit();
  const limit = maxBytes / (1024 * 1024);
  const t = useTranslations("resource.versions.manage");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const uploaded = useRef<UploadedResourceFile | null>(null);
  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0] ?? null;
      uploaded.current = null;
      setError(
        file && file.size > maxBytes ? t("upload.tooLarge", { limit }) : ""
      );
      setSelectedFile(file && file.size <= maxBytes ? file : null);
    },
    [t, maxBytes, limit]
  );
  const requireFile = async () => {
    if (!selectedFile) {
      setError(t("upload.required"));
      return null;
    }
    const currentLimits = await getUploadLimits();
    if (selectedFile.size > currentLimits.upload_max_bytes) {
      setError(
        t("upload.tooLarge", {
          limit: currentLimits.upload_max_bytes / (1024 * 1024),
        })
      );
      return null;
    }
    uploaded.current ??= await uploadResourceFile(
      resource.owner.handle,
      resource.slug,
      selectedFile
    );
    return uploaded.current;
  };
  const reset = () => {
    setSelectedFile(null);
    uploaded.current = null;
    setError("");
  };
  return { error, handleChange, limit, requireFile, reset, selectedFile };
};
