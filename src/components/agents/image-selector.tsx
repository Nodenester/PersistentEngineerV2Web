"use client";

import { useEffect, useState } from "react";
import { HardDrive, Box } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface ImageOption {
  id: string;
  name: string;
  description: string | null;
  tag: string;
  features: string[];
  size: string | null;
  isBuiltIn: boolean;
  isDefault: boolean;
}

interface ImageSelectorProps {
  value: string;
  onValueChange: (tag: string) => void;
}

export function ImageSelector({ value, onValueChange }: ImageSelectorProps) {
  const [images, setImages] = useState<ImageOption[]>([]);
  const [useCustom, setUseCustom] = useState(false);
  const [customTag, setCustomTag] = useState("");

  useEffect(() => {
    fetch("/api/agent-images")
      .then((r) => (r.ok ? r.json() : []))
      .then(setImages)
      .catch(() => setImages([]));
  }, []);

  const selectedImage = images.find((i) => i.tag === value);

  const handleSelectChange = (newValue: string) => {
    if (newValue === "__custom__") {
      setUseCustom(true);
      setCustomTag("");
    } else {
      onValueChange(newValue);
    }
  };

  if (useCustom) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Input
            value={customTag}
            onChange={(e) => {
              setCustomTag(e.target.value);
              onValueChange(e.target.value);
            }}
            placeholder="my-registry.com/image:tag"
            className="border-zinc-700 bg-zinc-950 text-zinc-50"
          />
          <button
            type="button"
            onClick={() => {
              setUseCustom(false);
              const defaultImg = images.find((i) => i.isDefault);
              if (defaultImg) onValueChange(defaultImg.tag);
            }}
            className="shrink-0 text-xs text-zinc-500 hover:text-zinc-300"
          >
            Use preset
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Select value={value} onValueChange={handleSelectChange}>
        <SelectTrigger className="border-zinc-700 bg-zinc-950 text-zinc-50 w-full">
          <SelectValue placeholder="Select image">
            {selectedImage && (
              <div className="flex items-center gap-2">
                <HardDrive className="size-3.5 text-zinc-400" />
                <span>{selectedImage.name}</span>
                {selectedImage.isDefault && (
                  <span className="text-xs text-zinc-500">(default)</span>
                )}
              </div>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="bg-zinc-900 border-zinc-700">
          {images.map((img) => (
            <SelectItem key={img.id} value={img.tag}>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <Box className="size-3.5 text-zinc-400" />
                  <span className="font-medium">{img.name}</span>
                  {img.isDefault && (
                    <Badge variant="outline" className="text-[10px] px-1 py-0">
                      default
                    </Badge>
                  )}
                  {img.size && (
                    <span className="text-xs text-zinc-500">{img.size}</span>
                  )}
                </div>
                {img.description && (
                  <span className="text-xs text-zinc-500 ml-5">
                    {img.description}
                  </span>
                )}
              </div>
            </SelectItem>
          ))}

          <SelectItem value="__custom__">
            <div className="flex items-center gap-2 text-zinc-400">
              <HardDrive className="size-3.5" />
              <span>Custom image...</span>
            </div>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
