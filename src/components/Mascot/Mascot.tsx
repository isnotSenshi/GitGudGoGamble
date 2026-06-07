import './Mascot.css'

interface MascotProps {
  imagePath: string
}

export default function Mascot({ imagePath }: MascotProps) {
  return (
    <div className="mascot">
      <div className="mascot-frame">
        <img src={imagePath} alt="GGud" className="mascot-img" />
      </div>
      <span className="mascot-label">- Git Gud -</span>
    </div>
  )
}
