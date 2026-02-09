"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";


interface Ratio {
  aspect: number;
  setAspect: (aspect: number) => void ;
}

const ratios = [
  { label: "1:1", value: 1, w: 24, h: 24 },
  { label: "4:5", value: 4/5, w: 20, h: 26 },
  { label: "3:2", value: 3/2, w: 28, h: 18 },
  { label: "16:9", value: 16/9, w: 32, h: 18 },
  { label: "9:16", value: 9/16, w: 18, h: 32 },
];

export default function AspectRatioSelector({ aspect, setAspect }: Ratio) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-primary-700">
        Aspect Ratio
      </label>

      <Select
        defaultValue={String(aspect)}
        onValueChange={(val) => setAspect(Number(val))}
      >
        <SelectTrigger className="w-[120px] px-4 py-3 border-primary-300 rounded-lg shadow-sm bg-white">
          <SelectValue placeholder="Select Aspect Ratio" />
        </SelectTrigger>

        <SelectContent className="bg-white border border-gray-200 shadow-xl rounded-xl p-1">
          {ratios.map((ratio) => (
            <SelectItem
              key={ratio.value}
              value={String(ratio.value)}
              className="
                cursor-pointer flex items-center gap-3 px-3 py-2
                rounded-lg transition-all 
                focus:bg-accent-50 hover:bg-primary-50
              "
            >
              <div className="flex items-center gap-3">
                <div
                  className="bg-gray-300 rounded-sm"
                  style={{
                    width: ratio.w,
                    height: ratio.h,
                  }}
                />
                <span className="text-sm">{ratio.label}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>

  );
}
