export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-white dark:bg-gray-950 z-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        <p className="text-lg font-medium text-gray-600 dark:text-gray-400 animate-pulse">
          Loading Cafe BOBS...
        </p>
      </div>
    </div>
  )
}
