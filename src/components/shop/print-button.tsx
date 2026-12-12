"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      className="dugme dugme-acik print:hidden"
      onClick={() => {
        document.querySelectorAll("details").forEach((item) => (item.open = true));
        window.print();
      }}
    >
      Yazdır ya da PDF kaydet
    </button>
  );
}
