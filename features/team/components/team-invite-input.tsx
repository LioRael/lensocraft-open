"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TeamRole } from "@/features/team/types";

interface InviteInput {
  email: string;
  roleId: string;
}

interface TeamInviteInputProps {
  roles: TeamRole[];
  isLoadingRoles?: boolean;
  onInvite: (invites: InviteInput[]) => void;
  inviteButtonText?: string;
  placeholder?: string;
}

interface EmailChipProps {
  email: string;
  index: number;
  onRemove: (index: number) => void;
}

const EmailChip = ({ email, index, onRemove }: EmailChipProps) => {
  const handleRemove = useCallback(() => {
    onRemove(index);
  }, [index, onRemove]);

  return (
    <span className="flex items-center gap-1 rounded bg-muted px-2 py-1 text-sm">
      {email}
      <button
        className="rounded hover:bg-muted-foreground/20"
        onClick={handleRemove}
        type="button"
      >
        <X className="size-3.5" />
      </button>
    </span>
  );
};

const useEmailSelection = ({
  inputValue,
  selectedEmails,
  setInputValue,
  setSelectedEmails,
}: {
  inputValue: string;
  selectedEmails: string[];
  setInputValue: React.Dispatch<React.SetStateAction<string>>;
  setSelectedEmails: React.Dispatch<React.SetStateAction<string[]>>;
}) => {
  const addEmail = useCallback(() => {
    const email = inputValue.trim();
    if (email && !selectedEmails.includes(email)) {
      setSelectedEmails([...selectedEmails, email]);
      setInputValue("");
    }
  }, [inputValue, selectedEmails, setInputValue, setSelectedEmails]);

  const removeEmail = useCallback(
    (index: number) => {
      setSelectedEmails(
        selectedEmails.filter((_, currentIndex) => currentIndex !== index)
      );
    },
    [selectedEmails, setSelectedEmails]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        addEmail();
      } else if (
        e.key === "Backspace" &&
        inputValue === "" &&
        selectedEmails.length > 0
      ) {
        removeEmail(selectedEmails.length - 1);
      }
    },
    [addEmail, inputValue, removeEmail, selectedEmails.length]
  );

  return { addEmail, handleKeyDown, removeEmail };
};

export const TeamInviteInput = ({
  roles,
  isLoadingRoles = false,
  onInvite,
  inviteButtonText,
  placeholder = "name@example.com",
}: TeamInviteInputProps) => {
  const t = useTranslations("new.team.invite");
  const [inputValue, setInputValue] = useState("");
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>("");

  const defaultRole =
    roles.find((role) => role.name.toLowerCase() === "member") ??
    roles.find((role) => role.id === "viewer");

  const { addEmail, handleKeyDown, removeEmail } = useEmailSelection({
    inputValue,
    selectedEmails,
    setInputValue,
    setSelectedEmails,
  });

  const handleInvite = useCallback(() => {
    if (selectedEmails.length === 0) {
      return;
    }

    const roleId = selectedRole || defaultRole?.id || "";
    const invites = selectedEmails.map((email) => ({ email, roleId }));
    onInvite(invites);

    // Reset state.
    setSelectedEmails([]);
    setInputValue("");
  }, [defaultRole?.id, onInvite, selectedEmails, selectedRole]);

  const handleInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setInputValue(event.target.value);
    },
    []
  );

  const handleRoleChange = useCallback((value: string | null) => {
    if (value) {
      setSelectedRole(value);
    }
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <div className="relative flex flex-1 flex-wrap items-center gap-1.5 rounded-lg border bg-background px-3 py-2">
            {selectedEmails.map((email, index) => (
              <EmailChip
                email={email}
                index={index}
                key={email}
                onRemove={removeEmail}
              />
            ))}
            <input
              className="min-w-50 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              onBlur={addEmail}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder={selectedEmails.length === 0 ? placeholder : ""}
              type="email"
              value={inputValue}
            />
          </div>

          <Select
            defaultValue={defaultRole?.id}
            disabled={isLoadingRoles}
            onValueChange={handleRoleChange}
            value={selectedRole || defaultRole?.id || ""}
          >
            <SelectTrigger className="w-45">
              <SelectValue>
                {roles.find((r) => r.id === selectedRole)?.name ||
                  defaultRole?.name ||
                  t("form.role.placeholder")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {roles.map((role) => (
                <SelectItem key={role.id} value={role.id}>
                  {role.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            disabled={selectedEmails.length === 0 || isLoadingRoles}
            onClick={handleInvite}
            type="button"
          >
            {inviteButtonText || t("form.submit")}
          </Button>
        </div>

        <p className="text-muted-foreground text-xs">
          {t("form.email.description")}
        </p>
      </div>
    </div>
  );
};
