import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { cn } from "@/lib/utils";
import { Image, Upload, X } from "lucide-react";
import { Button } from "./button";

interface FileUploadProps {
  className?: string;
  value?: File | null;
  onChange?: (file: File | null) => void;
  onError?: (error: string) => void;
}

export function FileUpload({
  className,
  value,
  onChange,
  onError,
}: FileUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      if (!file.type.startsWith("image/")) {
        onError?.("Please upload an image file");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        onError?.("File size must be less than 5MB");
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      onChange?.(file);
    },
    [onChange, onError]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".gif"],
    },
    maxFiles: 1,
  });

  const removeFile = () => {
    setPreview(null);
    onChange?.(null);
  };

  return (
    <div className={cn("space-y-4 w-full", className)}>
      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-lg p-6 transition-colors",
          "hover:border-primary/50 hover:bg-muted/50",
          isDragActive && "border-primary/50 bg-muted/50",
          "flex flex-col items-center justify-center gap-2 cursor-pointer"
        )}
      >
        <input {...getInputProps()} />
        {preview ? (
          <div className="relative">
            <img
              src={preview}
              alt="Preview"
              className="max-h-32 rounded shadow-sm"
            />
            <div
              className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center cursor-pointer hover:bg-destructive/90"
              onClick={(e) => {
                e.stopPropagation();
                removeFile();
              }}
            >
              <X className="h-4 w-4" />
            </div>
          </div>
        ) : (
          <>
            <Upload className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {isDragActive
                ? "Drop the file here"
                : "Drag and drop a logo file, or click to select"}
            </p>
            <p className="text-xs text-muted-foreground">
              PNG, JPG or GIF (max. 5MB)
            </p>
          </>
        )}
      </div>
    </div>
  );
}
