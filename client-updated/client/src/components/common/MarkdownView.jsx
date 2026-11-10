import MarkdownRenderer from '../MarkdownRenderer';

export default function MarkdownView({ content, className = '' }) {
  return <MarkdownRenderer className={className}>{content}</MarkdownRenderer>;
}