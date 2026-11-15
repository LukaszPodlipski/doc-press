export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn, user } = useUserSession()

  if (to.path.startsWith('/panel') && !loggedIn.value) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }
  if (to.path === '/login' && loggedIn.value) {
    return navigateTo('/panel')
  }
  if (to.meta.roles && user.value && !to.meta.roles.includes(user.value.role)) {
    return navigateTo('/panel')
  }
})
