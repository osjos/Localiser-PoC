import { useState } from "react";
import { FileUpload } from "./file-upload";
import { useToast } from "@/hooks/use-toast";
import { Store } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

interface StorageLogoUploadProps {
  store: Store;
  onSuccess?: () => void;
}

export function StoreLogoUpload({ store, onSuccess }: StorageLogoUploadProps) {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const handleUpload = async (file: File | null) => {
    if (!file) return;

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      // Use fetch directly since apiRequest doesn't handle FormData properly
      const response = await fetch(`/api/store/${store.id}/logo`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to upload logo');
      }

      toast({
        title: "Logo uploaded",
        description: "The store logo has been updated successfully.",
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
  };

  const handleError = (error: string) => {
    toast({
      title: "Upload failed",
      description: error,
      variant: "destructive",
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <h3 className="text-lg font-medium">Store Logo</h3>
        {uploading && <div className="text-sm text-muted-foreground">Uploading...</div>}
      </div>
      <FileUpload
        onChange={handleUpload}
        onError={handleError}
      />
      <p className="text-sm text-muted-foreground">
        Upload a logo for {store.chainAffiliation || "this store"}. 
        The logo will be displayed on the store listing and map.
      </p>
    </div>
  );
}