import { useNavigate } from "react-router-dom"
import { assets } from "../assets/assets"

const Hero = () => {
    const navigate = useNavigate()

  return (
    <div className="px-4 sm:px-20 xl:px-32 relative inline-flex flex-col w-full justify-center bg-[#FFFCF9] min-h-screen">
      <div className="text-center mb-6">
        <h1 className="text-3xl sm:text-5xl md:text-6xl 2xl:text-7xl font-semibold mx-auto leading-[1.2] text-[#25232A]">
            Create amazing content <br /> with <span className="text-[#6B2FA0]">AI Tools</span>
        </h1>
        <p className="mt-4 max-w-xs sm:max-w-lg 2xl:max-w-xl m-auto text-sm sm:text-base text-[#77727D]">
            Transform your content creation with our suite of premium AI tools.
            Write articles, generate images, and enhance your workflow.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-4 text-sm">
        <button onClick={() => navigate('/ai')} className="bg-[#6B2FA0] text-white px-8 py-3 rounded-xl hover:bg-[#572382] active:scale-95 transition cursor-pointer font-medium shadow-sm">Start creating now</button>
        <button onClick={() => navigate('/ai')} className="bg-white px-8 py-3 rounded-xl border border-[#E7DFD6] hover:bg-[#F5F1ED] active:scale-95 transition cursor-pointer font-medium text-[#25232A]">Watch Demo</button>
      </div>

      <div className="flex items-center justify-center gap-3 mt-8 mx-auto text-xs text-[#77727D] font-mono">
        <img src={assets.user_group} alt="" className="h-6 object-contain" /> Trusted by 5k+ people
      </div>
    </div>
  )
}

export default Hero