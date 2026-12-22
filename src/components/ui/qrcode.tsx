import { useQRCode } from 'next-qrcode'

export function QRCode({ text, label }: { text: string; label: string }) {
  const { Canvas } = useQRCode()

  return (
    <span role="img" aria-label={label} className="contents">
      <Canvas
        text={text}
        options={{
          errorCorrectionLevel: 'M',
          margin: 3,
          scale: 4,
          width: 200,
          color: {
            // Plain black on white: some authenticator apps fail on colored QR codes
            dark: '#000000FF',
            light: '#FFFFFFFF',
          },
        }}
      />
    </span>
  )
}

export default QRCode
