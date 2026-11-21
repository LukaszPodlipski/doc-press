export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn, user } = useUserSession()

  if (to.path.startsWith('/panel') && !loggedIn.value) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }
  if (!user.value) return
  if (to.path === '/login' || to.path === '/panel') {
    return navigateTo(PANEL_HOME[user.value.role], { replace: true })
  }
  if (to.meta.roles && !to.meta.roles.includes(user.value.role)) {
    return navigateTo(PANEL_HOME[user.value.role], { replace: true })
  }
})
