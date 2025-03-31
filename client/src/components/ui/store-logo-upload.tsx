import { useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { Store } from "@shared/schema";
import { Button } from "./button";
import { Upload, Loader2 } from "lucide-react";

interface StorageLogoUploadProps {
  store: Store;
  onSuccess?: () => void;
}

export function StoreLogoUpload({ store, onSuccess }: StorageLogoUploadProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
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

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`/api/store/${store.id}/logo`, {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `Upload failed with status ${response.status}`);
      }

      const result = await response.json();

      toast({
        title: "Logo uploaded",
        description: result.storesAffected > 1 
          ? `Logo updated for all ${result.storesAffected} stores in the ${store.chainAffiliation} chain.` 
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
      // Reset the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Store Logo</h3>
        {uploading && <div className="text-sm text-muted-foreground">Uploading...</div>}
      </div>
      
      <div className="flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="image/*"
          onChange={handleFileChange}
        />
        
        <Button 
          type="button" 
          variant="outline" 
          onClick={handleButtonClick}
          disabled={uploading}
          className="w-full"
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 mr-2" />
              Upload Logo
            </>
          )}
        </Button>
      </div>
      
      <p className="text-sm text-muted-foreground">
        Upload a logo for {store.chainAffiliation || "this store"}. 
        The logo will be displayed on the store listing and map.
      </p>
    </div>
  );
}