import { Route, Routes } from "react-router-dom"
import Home from "./pages/Home"
import Layout from './pages/Layout'
import DashBoard from './pages/DashBoard'
import WriteArticle from './pages/WriteArticle'
import BlogTitles from './pages/BlogTitles'
import GenerateImages from './pages/GenerateImages'
import RemoveBackground from './pages/RemoveBackground'
import RemoveObjects from './pages/RemoveObjects'
import ReviewResume from './pages/ReviewResume'
import Community from './pages/Community'
import AgentWorkspace from './pages/AgentWorkspace'
import CareerCopilot from './pages/CareerCopilot'
import GenerateCode from './pages/GenerateCode'
import GenerateReadme from './pages/GenerateReadme'
import CodeAuditor from './pages/CodeAuditor'
import { Toaster } from 'react-hot-toast'

const App = () => { 
  return(
    <div className="bg-[#FFFCF9] min-h-screen text-[#25232A] selection:bg-[#6B2FA0]/20">
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            background: '#FFFFFF',
            color: '#25232A',
            border: '1px solid #E7DFD6',
            fontSize: '13px',
            fontFamily: 'Plus Jakarta Sans, sans-serif',
          },
        }}
      />
      <Routes>
        <Route path='/' element={<Home />}/>
        <Route path='/ai' element={<Layout />}>
          <Route index element={<DashBoard />}/>
          <Route path='blog-titles' element={<BlogTitles />}/>
          <Route path='community' element={<Community />} />
          <Route path='write-article' element={<WriteArticle />}/>
          <Route path='generate-images' element={<GenerateImages/>}/>
          <Route path='remove-background' element={<RemoveBackground />}/>
          <Route path='remove-object' element={<RemoveObjects />} />
          <Route path='review-resume' element={<ReviewResume />} />
          <Route path="agent-workspace" element={<AgentWorkspace />} />
          <Route path="career-copilot" element={<CareerCopilot />} />
          <Route path="generate-code" element={<GenerateCode />} />
          <Route path="generate-readme" element={<GenerateReadme />} />
          <Route path="code-auditor" element={<CodeAuditor />} />
        </Route>
      </Routes>
    </div>
  )
}

export default App