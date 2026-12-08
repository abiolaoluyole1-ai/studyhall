import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Studyhall",
    short_name: "Studyhall",
    description: "CBT exams, instant marking and report cards for schools.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f1e8",
    theme_color: "#1b1c3d",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }, { src: "/apple-icon", sizes: "180x180", type: "image/png" }],
  };
}
