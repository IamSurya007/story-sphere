"use-client";
import React, { useState, useEffect } from "react";
import Cropper from "react-easy-crop";
import { X } from "lucide-react";
import AspectRatioSelector from "./aspect-ratio-selector";

interface Props {
  image: string;
  onClose: () => void;
  onCropComplete: (cropedBlob: Blob) => void;
}

const imageCropperModal = ({ image, onClose, onCropComplete }: Props) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [aspect, setAspect] = useState<number>(1);


  useEffect(() => {
    setTimeout(() => setIsOpen(true), 10);
  }, []);

  const closeModal = () => {
    setIsOpen(false);
    setTimeout(onClose, 250);
  };
  

  const getCroppedImg = async () => {
    const img = await createImage(image);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx || !croppedAreaPixels) return;
    canvas.width = croppedAreaPixels.width;
    canvas.height = croppedAreaPixels.height;

    ctx.drawImage(
      img,
      croppedAreaPixels.x,
      croppedAreaPixels.y,
      croppedAreaPixels.width,
      croppedAreaPixels.height,
      0,
      0,
      croppedAreaPixels.width,
      croppedAreaPixels.height
    );
    return new Promise<Blob>((resolve) => {
      canvas.toBlob((blob) => resolve(blob as Blob), "image/jpeg");
    });
  };

  const createImage = async (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve) => {
      const img = new Image();
      img.src = url;
      img.onload = () => resolve(img);
    });

  const handleCrop = async () => {
    const croppedBlob = await getCroppedImg();
    closeModal();
    if (croppedBlob) onCropComplete(croppedBlob);
  };

  return (
    <div
      className={`
        fixed inset-0 z-50 flex items-center justify-center
        bg-black/50 backdrop-blur-sm
        transition-opacity duration-300
        ${isOpen ? "opacity-100" : "opacity-0 pointer-events-none"}
      `}
    >
      <div
        className={`
          bg-white p-4 shadow-lg w-[90%] max-w-md
          transform transition-all duration-300
          ${
            isOpen
              ? "scale-100 translate-y-0 opacity-100"
              : "scale-95 translate-y-4 opacity-0"
          }
        `}
      >
        <div className="pb-4 w-full flex justify-end">
          <X size={20} onClick={closeModal} className="cursor-pointer" color="black" strokeWidth={2} />
        </div>

        <div className="relative w-full h-64 bg-gray-200 mb-4">
          <Cropper
            image={image}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, pixels) => setCroppedAreaPixels(pixels)}
          />
        </div>
        <div className="py-4">
          <AspectRatioSelector aspect={aspect} setAspect={setAspect} />
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={closeModal}
            className="px-4 py-2 text-black border border-black rounded"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCrop}
            className="px-4 py-2 bg-accent-600 text-white rounded"
          >
            Crop & Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default imageCropperModal;
