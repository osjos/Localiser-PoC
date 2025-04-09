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
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    console.log("File selected:", file.name, "Type:", file.type, "Size:", file.size);
    setError(null);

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

    // Additional validation for chain affiliation
    if (!store.chainAffiliation) {
      const errorMsg = "Cannot upload logo: store has no chain affiliation";
      setError(errorMsg);
      toast({
        title: "Upload failed",
        description: errorMsg,
        variant: "destructive",
      });
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      console.log("Starting upload for store ID:", store.id);
      console.log("Chain affiliation:", store.chainAffiliation);

      const response = await fetch(`/api/store/${store.id}/logo`, {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      console.log("Upload response status:", response.status);
      
      const responseText = await response.text();
      console.log("Response text:", responseText);
      
      if (!response.ok) {
        throw new Error(responseText || `Upload failed with status ${response.status}`);
      }

      // Try to parse the response as JSON
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (e) {
        console.error("Failed to parse response as JSON:", e);
        throw new Error("Invalid server response");
      }

      toast({
        title: "Logo uploaded",
        description: result.storesAffected > 1 
          ? `Logo updated for all ${result.storesAffected} stores in the ${store.chainAffiliation} chain.` 
          : "The store logo has been updated successfully.",
      });

      // Force refresh of the images in the UI with random URL parameter
      const logoUrl = `/logos/${store.chainAffiliation?.toLowerCase().replace(/\s+/g, '-')}.png`;
      const timestamp = Date.now();
      
      // Clear any cached versions from the browser cache
      const img = new Image();
      img.src = `${logoUrl}?t=${timestamp}`;
      
      onSuccess?.();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to upload logo";
      setError(errorMessage);
      console.error("Logo upload failed:", errorMessage);
      
      toast({
        title: "Upload failed",
        description: errorMessage,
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
      
      <div className="flex flex-col gap-2">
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
        
        {error && (
          <div className="text-sm text-red-500 mt-1">
            Error: {error}
          </div>
        )}
        
        {!store.chainAffiliation && (
          <div className="text-sm text-amber-500 mt-1">
            Warning: This store has no chain affiliation. Please add one before uploading a logo.
          </div>
        )}
      </div>
      
      <p className="text-sm text-muted-foreground">
        Upload a logo for {store.chainAffiliation || "this store"}. 
        The logo will be displayed on the store listing and map.
      </p>
    </div>
  );
}