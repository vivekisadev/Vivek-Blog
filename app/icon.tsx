import { ImageResponse } from "next/og"
import fs from "fs"
import path from "path"

export const size = {
  width: 128,
  height: 128,
}
export const contentType = "image/png"

export default function Icon() {
  const logoPath = path.join(process.cwd(), "public", "viveklogo.jpg")
  let dataUri = ""

  if (fs.existsSync(logoPath)) {
    const buffer = fs.readFileSync(logoPath)
    dataUri = `data:image/jpeg;base64,${buffer.toString("base64")}`
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "50%",
          overflow: "hidden",
          background: "#F8F6F1",
        }}
      >
        {dataUri ? (
          <img
            src={dataUri}
            alt="Vivek Verma"
            width={128}
            height={128}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              borderRadius: "50%",
            }}
          />
        ) : (
          <span
            style={{
              fontSize: 64,
              fontWeight: 700,
              color: "#18181B",
            }}
          >
            V
          </span>
        )}
      </div>
    ),
    {
      ...size,
    }
  )
}
