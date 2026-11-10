import { useNavigate } from "react-router-dom"
import { AiToolsData } from "../assets/assets"
import { useUser } from "@clerk/clerk-react"

const AiTools = () => {
    const navigate = useNavigate()
    const { user } = useUser()

  return (
    <div className="px-4 sm:px-20 xl:px-32 my-24">
      <div className="text-center">
        <h2 className="text-[#25232A] text-[42px] font-semibold">Powerful AI tools</h2>
        <p className="text-[#77727D] max-w-lg mx-auto">Everything you need to create, enhance, and optimize your content with cutting-edge AI technology.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10 justify-items-center">
        {AiToolsData.map((tool, index) => (
            <div 
              key={index} 
              className="p-8 max-w-sm w-full rounded-2xl bg-white shadow-sm border border-[#E7DFD6] hover:border-[#6B2FA0]/40 hover:-translate-y-1 transition-all duration-300 cursor-pointer" 
              onClick={() => user && navigate(tool.path)}
            >
                <tool.Icon className="w-12 h-12 p-3 text-white rounded-xl shadow-sm" style={{ background: `linear-gradient(to bottom, ${tool.bg.from}, ${tool.bg.to})` }} />
                <h3 className="mt-6 mb-3 text-lg font-semibold text-[#25232A]">{tool.title}</h3>
                <p className="text-[#77727D] text-sm leading-relaxed">{tool.description}</p>
            </div>
        ))}
      </div>
    </div>
  )
}

export default AiTools