"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { toastManager } from "@/components/ui/toast";
import { getCategoryIcon } from "@/features/resource/icons";
import {
  useCategories,
  useUpdateResourceCategories,
  useUpdateResourceTags,
} from "@/features/resource/queries";
import type { Category, Resource } from "@/features/resource/types";
import { cn } from "@/lib/utils";

interface ResourceTagsFormProps {
  resource: Resource;
}

const CategoryItem = ({
  category,
  checked,
  onToggle,
}: {
  category: Category;
  checked: boolean;
  onToggle: (slug: string, checked: boolean) => void;
}) => {
  const Icon = getCategoryIcon(category.icon);
  const inputId = `category-${category.slug}`;

  const handleCheckedChange = useCallback(
    (value: boolean | string) => {
      onToggle(category.slug, value === true);
    },
    [onToggle, category.slug]
  );

  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors",
        checked
          ? "border-primary bg-primary/5"
          : "border-border hover:border-primary/50"
      )}
      htmlFor={inputId}
    >
      <Checkbox
        checked={checked}
        id={inputId}
        onCheckedChange={handleCheckedChange}
      />
      <Icon className="size-4 text-muted-foreground" />
      <span className="text-sm">{category.name}</span>
    </label>
  );
};

export const ResourceTagsForm = ({ resource }: ResourceTagsFormProps) => {
  const router = useRouter();
  const t = useTranslations("resource.tags");
  const { data: categories } = useCategories(
    resource.resource_type,
    resource.game_id
  );
  const updateCategories = useUpdateResourceCategories(
    resource.owner.handle,
    resource.slug
  );
  const updateTags = useUpdateResourceTags(
    resource.owner.handle,
    resource.slug
  );

  const form = useForm({
    defaultValues: {
      categories: resource.categories?.map((category) => category.slug) ?? [],
      tags: resource.tags ?? [],
    },
    onSubmit: async ({ value }) => {
      try {
        await Promise.all([
          updateCategories.mutateAsync(value.categories),
          updateTags.mutateAsync(value.tags),
        ]);
        toastManager.add({
          description: t("toast.success.description"),
          title: t("toast.success.title"),
          type: "success",
        });
        router.refresh();
      } catch {
        toastManager.add({
          description: t("toast.error.description"),
          title: t("toast.error.title"),
          type: "error",
        });
      }
    },
    validationLogic: revalidateLogic({
      mode: "submit",
      modeAfterSubmission: "change",
    }),
  });

  const handleCategoryToggle = useCallback(
    (categorySlug: string, checked: boolean) => {
      const currentCategories = form.state.values.categories;
      if (checked) {
        form.setFieldValue("categories", [...currentCategories, categorySlug]);
      } else {
        form.setFieldValue(
          "categories",
          currentCategories.filter((c) => c !== categorySlug)
        );
      }
    },
    [form]
  );

  const handleFormSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      await form.handleSubmit();
    },
    [form]
  );

  const isPending =
    form.state.isSubmitting ||
    updateCategories.isPending ||
    updateTags.isPending;

  return (
    <Form
      aria-label={t("ariaLabel")}
      id="resource-tags-form"
      noValidate
      onSubmit={handleFormSubmit}
    >
      <div className="flex flex-col gap-6">
        {/* 分类 */}
        <form.Field name="categories">
          {(field) => (
            <Field name={field.name}>
              <FieldLabel>{t("fields.categories.label")}</FieldLabel>
              <FieldDescription>
                {t("fields.categories.description")}
              </FieldDescription>
              <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {categories.map((category) => (
                  <CategoryItem
                    category={category}
                    checked={field.state.value.includes(category.slug)}
                    key={category.id}
                    onToggle={handleCategoryToggle}
                  />
                ))}
              </div>
            </Field>
          )}
        </form.Field>

        {/* 自定义标签 */}
        {/*<form.Field name="tags">
          {(field) => (
            <Field name={field.name}>
              <FieldLabel>{t("fields.tags.label")}</FieldLabel>
              <FieldDescription>
                {t("fields.tags.description")}
              </FieldDescription>
              <TagInput
                onTagsChange={(tags) => field.handleChange(tags)}
                placeholder={t("fields.tags.placeholder")}
                tags={field.state.value}
              />
            </Field>
          )}
        </form.Field>*/}

        {/* 提交按钮 */}
        <div className="flex items-center justify-end gap-3 border-t pt-6">
          <Button disabled={isPending} type="submit">
            {isPending ? t("actions.saving") : t("actions.save")}
          </Button>
        </div>
      </div>
    </Form>
  );
};
