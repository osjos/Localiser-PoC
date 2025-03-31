import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useToast } from "@/hooks/use-toast";
import { Store } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "./button";
import { Upload, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface StorageLogoUploadProps {
  store: Store;
  onSuccess?: () => void;
}

export function StoreLogoUpload({ store, onSuccess }: StorageLogoUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const { toast } = useToast();

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      if (!file.type.startsWith("image/")) {
        toast({
          title: "Upload failed",
          description: "Please upload an image file",
          variant: "destructive",
        });
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "Upload failed",
          description: "File size must be less than 5MB",
          variant: "destructive",
        });
        return;
      }

      // Show preview
      const reader = new FileReader();
      reader.onload = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);

      // Upload file
      try {
        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        const response = await apiRequest("POST", `/api/store/${store.id}/logo`, formData);

        toast({
          title: "Logo uploaded",
          description: response.storesAffected > 1 
            ? `Logo updated for all ${response.storesAffected} stores in the ${store.chainAffiliation} chain.` 
            : "The store logo has been updated successfully.",
        });

        onSuccess?.();
      } catch (error) {
        toast({
          title: "Upload failed",
          description: error instanceof Error ? error.message : "Failed to upload logo",
          variant: "destructive",
        });
      } finally {
        setUploading(false);
      }
    },
    [store, toast, onSuccess]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif'],
    },
    maxFiles: 1,
  });

  const removeFile = () => {
    setPreview(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <h3 className="text-lg font-medium">Store Logo</h3>
        {uploading && <div className="text-sm text-muted-foreground">Uploading...</div>}
      </div>
      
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
      
      <p className="text-sm text-muted-foreground">
        Upload a logo for {store.chainAffiliation || "this store"}. 
        The logo will be displayed on the store listing and map.
      </p>
    </div>
  );
}