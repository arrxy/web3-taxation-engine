"use client";

import CSVUploader from "@/components/CSVUploader";

type Props = {
  onFilesSelected?: (files: File[]) => void;
  onBinanceClick?: () => void;
  onJupiterClick?: () => void;
};

export default function UploadWallet({
  onFilesSelected,
  onBinanceClick,
  onJupiterClick,
}: Props) {
  return (
    <CSVUploader
      onFilesSelected={onFilesSelected}
      onBinanceClick={onBinanceClick}
      onJupiterClick={onJupiterClick}
    />
  );
}
